import type { FurnitureInput } from "../domain/types";
import { FURNITURE_PRESETS, THICKNESSES } from "../domain/constants";
import { resolvePresetStatus } from "../state/presetStatus";
import { NumberField, Preset } from "./Fields";
export const templates = {
  "open-shelf": "オープンシェルフ",
  "simple-box": "シンプルボックス",
  "u-rack": "コの字ラック",
};
function presetSummary(furniture: FurnitureInput): string {
  return `${templates[furniture.templateId]}・幅${furniture.widthMm}`;
}
export function FurnitureForm({
  f,
  change,
  basePresetId = null,
  onSelectPreset,
}: {
  f: FurnitureInput;
  change: (v: Partial<FurnitureInput>) => void;
  basePresetId?: string | null;
  onSelectPreset?: (presetId: string, furniture: FurnitureInput) => void;
}) {
  const presetStatus = resolvePresetStatus(f, basePresetId);
  const applyPreset = (presetId: string, furniture: FurnitureInput) => {
    if (onSelectPreset) {
      onSelectPreset(presetId, { ...furniture });
    } else {
      change({ ...furniture });
    }
  };
  return (
    <>
      <h2>家具の設計</h2>
      <fieldset className="preset-box">
        <legend>まずは見本から試す（1タップ入力）</legend>
        <div className="choices preset-choices">
          {FURNITURE_PRESETS.map((preset) => {
            const applied =
              presetStatus.kind === "applied" &&
              presetStatus.preset.id === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={
                  applied ? "preset-chip preset-chip-applied" : "preset-chip"
                }
                onClick={() => applyPreset(preset.id, preset.furniture)}
              >
                <span className="preset-chip-title">
                  {applied && (
                    <span className="preset-check" aria-hidden="true">
                      ✓
                    </span>
                  )}
                  {preset.label}
                </span>
                <small className="preset-chip-sub">
                  {presetSummary(preset.furniture)}
                </small>
              </button>
            );
          })}
        </div>
        <p className="hint preset-hint">
          押すと下の「基本の形」と寸法・板厚・組み方が見本どおりに切り替わります。読込後は自由に微調整できます。
        </p>
        <p className="preset-status" role="status">
          {presetStatus.kind === "applied" && (
            <span>
              <span className="preset-check" aria-hidden="true">
                ✓
              </span>
              「{presetStatus.preset.label}」の見本を適用中
            </span>
          )}
          {presetStatus.kind === "modified" && (
            <>
              <span>「{presetStatus.preset.label}」をベースに調整中</span>
              <button
                type="button"
                className="preset-reset-btn"
                onClick={() =>
                  applyPreset(
                    presetStatus.preset.id,
                    presetStatus.preset.furniture,
                  )
                }
              >
                見本に戻す
              </button>
            </>
          )}
        </p>
      </fieldset>
      <fieldset className="shape-group">
        <legend>基本の形</legend>
        <div className="choices">
          {Object.entries(templates).map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === f.templateId}
              onClick={() =>
                change({ templateId: id as FurnitureInput["templateId"] })
              }
            >
              {name}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="hint">外寸は、完成した家具の外側から外側までのサイズです。幅80 cmなら「800」mmと入力します。</p>
      <div className="fields">
        {(["widthMm", "heightMm", "depthMm"] as const).map((k, i) => (
          <NumberField
            key={k}
            label={["外寸幅 mm", "高さ mm", "奥行 mm"][i]}
            value={f[k]}
            onChange={(v) => change({ [k]: v })}
          />
        ))}
      </div>
      <Preset
        label="使う板の厚さ（板厚）mm"
        options={THICKNESSES}
        value={f.thicknessMm}
        onChange={(v) => change({ thicknessMm: v })}
      />
      <label>
        組み方
        <select
          value={f.joinery}
          onChange={(e) =>
            change({ joinery: e.target.value as FurnitureInput["joinery"] })
          }
        >
          <option value="top-over">天板被せ</option>
          <option value="side-through">側板通し</option>
        </select>
      </label>
      <p className="hint">{f.joinery === "top-over"
        ? "天板被せは、左右の板の上にいちばん上の板（天板）を載せる組み方です。天板の長さが家具の幅になります。"
        : "側板通しは、左右の板を家具と同じ高さにして、その間に天板をはさむ組み方です。天板は左右の板の厚みぶん短くなります。"}</p>
      {f.templateId === "open-shelf" && (
        <NumberField
          label="中に入れる棚板の枚数（天板・底板を除く）"
          step={1}
          value={f.shelfCount}
          onChange={(v) => change({ shelfCount: v })}
        />
      )}
      {f.templateId === "simple-box" && (
        <label>
          <input
            type="checkbox"
            checked={f.hasBackPanel}
            onChange={(e) => change({ hasBackPanel: e.target.checked })}
          />{" "}
          背面を板で閉じる（はめ込み背板）
        </label>
      )}
    </>
  );
}
