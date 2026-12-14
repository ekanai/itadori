import { useMemo, useState } from "react";
import { initial, useItadoriState } from "./state/useItadoriState";
import { deriveFurniture } from "./domain/furniture/templates";
import { packGuillotine } from "./domain/packing/guillotine";
import { autoSelect } from "./domain/packing/autoSelect";
import { FEEDBACK_FORM_URL, STANDARD_STOCK_BOARDS, THICKNESSES } from "./domain/constants";
import { collectPlanErrors } from "./domain/validation";
import { encodeShareHash } from "./state/shareUrl";
import {
  activePreviewId,
  NO_PREVIEW,
  planSignature,
  selectPreview,
} from "./state/previewSelection";
import { nextBasePresetIdOnEdit } from "./state/presetStatus";
import { Header } from "./components/Header";
import { FurnitureForm } from "./components/FurnitureForm";
import { FurniturePreviewSvg } from "./components/FurniturePreviewSvg";
import { PartsEditor, PartsTable } from "./components/PartsEditor";
import { Preset } from "./components/Fields";
import { CuttingSettingsPanel } from "./components/CuttingSettingsPanel";
import { StockComparisonBar } from "./components/StockComparisonBar";
import { CuttingLayoutView } from "./components/CuttingLayoutView";
import { PrintCutSheet } from "./components/PrintCutSheet";
import { Disclaimer } from "./components/Disclaimer";
export default function App() {
  const { state, set, saved, isSharedView, returnToOwnDesign } = useItadoriState(),
    { furniture: f, config: c } = state;
  const [previewSel, setPreviewSel] = useState(NO_PREVIEW),
    [showSheet, show] = useState(false),
    [basePresetId, setBasePresetId] = useState<string | null>(null);
  const shareHash = useMemo(() => encodeShareHash(state), [state]);
  const [copyStatus, setCopyStatus] = useState<{
    hash: string;
    message: string;
    fallbackUrl?: string;
  } | null>(null);
  const furniture = state.mode === "furniture";
  const derived = useMemo(() => deriveFurniture(f), [f]);
  const parts = furniture ? derived.parts : state.parts;
  const errors = collectPlanErrors(state, parts, derived.errors);
  const ready = !errors.length && parts.length > 0;
  // 設計内容が変わったら比較バーの一時プレビューを無効化し、最新のおすすめ規格を表示する
  const signature = useMemo(
    () => planSignature(parts, c.kerfMm),
    [parts, c.kerfMm],
  );
  const preview = activePreviewId(previewSel, signature);
  // 古い選択は破棄する（寸法を変えて元に戻した場合に旧選択が復活しないように）
  if (previewSel.signature && !preview) setPreviewSel(NO_PREVIEW);
  const auto = useMemo(
    () =>
      ready && c.stockMode === "auto" ? autoSelect(parts, c.kerfMm) : null,
    [ready, c.stockMode, c.kerfMm, parts],
  );
  const manual = useMemo(() => {
    if (!ready || c.stockMode !== "manual") return null;
    const stock = STANDARD_STOCK_BOARDS.find(
      (s) => s.id === c.selectedStockId,
    ) ?? {
      id: "custom",
      category: "custom" as const,
      label: c.customStockWidthMm + " × " + c.customStockLengthMm + " mm",
      lengthMm: c.customStockLengthMm,
      widthMm: c.customStockWidthMm,
    };
    return packGuillotine(parts, stock, c.kerfMm);
  }, [ready, c, parts]);
  const r =
    manual ??
    auto?.candidates.find((v) => v.stock.id === preview) ??
    auto?.recommended ??
    auto?.candidates[0];
  const printable = !!r && !r.unplacedParts.length;
  const sheet = printable && (
    <PrintCutSheet r={r!} parts={parts} thickness={f.thicknessMm} />
  );
  async function copyShareUrl() {
    if (!shareHash || !printable) return;
    const url = window.location.origin + window.location.pathname + shareHash;
    setCopyStatus(null);
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus({ hash: shareHash, message: "設計URLをコピーしました。" });
    } catch {
      setCopyStatus({
        hash: shareHash,
        message: "コピーできませんでした。以下のURLを選択してコピーしてください。",
        fallbackUrl: url,
      });
    }
  }
  return (
    <>
      <div className="workspace">
        <Header
          mode={state.mode}
          change={(mode) => {
            if (mode !== state.mode) set({ ...state, mode });
          }}
          printable={printable}
          reset={() => {
            if (confirm("設計内容を初期化しますか？")) {
              set(initial);
              setPreviewSel(NO_PREVIEW);
              setBasePresetId(null);
              show(false);
            }
          }}
        />
        <main>
          {isSharedView && (
            <div className="shared-banner" role="status">
              <p>共有された設計を閲覧中です。自分の設計は保存されたままです。編集すると、この設計を端末に保存します。</p>
              <button onClick={() => {
                returnToOwnDesign();
                setPreviewSel(NO_PREVIEW);
                setBasePresetId(null);
                show(false);
                setCopyStatus(null);
              }}>自分の設計に戻る</button>
            </div>
          )}
          <div className="heading">
            <div>
              <h1>板取り設計室</h1>
              <p>家具の寸法から、必要な板材とカット図を計算します。</p>
            </div>
            <small>
              {isSharedView
                ? "共有された設計を一時閲覧中"
                : saved ? "この端末に保存済み" : "端末への保存が利用できません"}
            </small>
          </div>
          <div className="columns">
            <aside>
              <section>
                {furniture ? (
                  <>
                    <FurnitureForm
                      f={f}
                      basePresetId={basePresetId}
                      onSelectPreset={(presetId, furnitureInput) => {
                        setBasePresetId(presetId);
                        set({ ...state, furniture: { ...furnitureInput } });
                      }}
                      change={(v) => {
                        setBasePresetId((prev) =>
                          nextBasePresetIdOnEdit(f, prev),
                        );
                        set({ ...state, furniture: { ...f, ...v } });
                      }}
                    />
                    {!derived.errors.length && (
                      <>
                        <FurniturePreviewSvg
                          f={f}
                          d={derived.innerDimensions}
                        />
                        <PartsTable parts={parts} />
                        <button
                          onClick={() => {
                            if (
                              !state.parts.length ||
                              confirm("自由入力のパーツ一覧を置き換えますか？")
                            )
                              set({
                                ...state,
                                parts: parts.map((p) => ({ ...p })),
                                mode: "custom",
                              });
                          }}
                        >
                          このパーツを自由編集へコピー
                        </button>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <PartsEditor
                      parts={parts}
                      change={(parts) => set({ ...state, parts })}
                    />
                    <Preset
                      label="板厚 mm"
                      value={f.thicknessMm}
                      options={THICKNESSES}
                      onChange={(thicknessMm) =>
                        set({ ...state, furniture: { ...f, thicknessMm } })
                      }
                    />
                  </>
                )}
              </section>
              <CuttingSettingsPanel
                c={c}
                change={(v) => set({ ...state, config: { ...c, ...v } })}
              />
            </aside>
            <section className="results">
              <h2>板取り結果</h2>
              {errors.map((e) => (
                <p role="alert" key={e}>
                  {e}
                </p>
              ))}
              {!errors.length && !parts.length && (
                <p>パーツを追加するとカット図が表示されます。</p>
              )}
              {auto && !auto.recommended && (
                <p role="alert">
                  全パーツが収まる定番規格がありません。手動指定でカスタム規格を入力してください。
                </p>
              )}
              {r && (
                <>
                  {auto && (
                    <StockComparisonBar
                      auto={auto}
                      selected={r.stock.id}
                      change={(id) => setPreviewSel(selectPreview(id, signature))}
                    />
                  )}
                  <CuttingLayoutView r={r} />
                </>
              )}
              <div className="result-actions">
                {printable && (
                  <button onClick={() => show(!showSheet)}>
                    {showSheet ? "依頼表を閉じる" : "店頭提示用の依頼表を見る"}
                  </button>
                )}
                <button disabled={!printable || !shareHash} onClick={copyShareUrl}>
                  設計URLをコピー
                </button>
                <FeedbackLink />
              </div>
              {!shareHash && (
                <p className="hint">共有できる設計はパーツ50行・URLハッシュ4096文字までです。パーツ行数や名前の長さを減らしてください。</p>
              )}
              {copyStatus && copyStatus.hash === shareHash && (
                <>
                  <p className="hint" role="status">{copyStatus.message}</p>
                  {copyStatus.fallbackUrl && (
                    <label>
                      共有用URL
                      <input readOnly value={copyStatus.fallbackUrl} onFocus={(e) => e.currentTarget.select()} />
                    </label>
                  )}
                </>
              )}
              {showSheet && sheet}
            </section>
          </div>
        </main>
        <footer className="site-footer">
          <FeedbackLink />
          <Disclaimer />
        </footer>
      </div>
      <div className="print-only">
        {sheet || <p>全パーツが配置できると依頼表を印刷できます。</p>}
      </div>
    </>
  );
}

function FeedbackLink() {
  return FEEDBACK_FORM_URL ? (
    <a className="feedback-link" href={FEEDBACK_FORM_URL} target="_blank" rel="noopener noreferrer">
      使ってみた感想を送る（匿名・3問）
    </a>
  ) : null;
}
