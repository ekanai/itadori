import type { FurnitureInput } from "../domain/types";
import { FURNITURE_PRESETS, matchingPresetId, THICKNESSES } from "../domain/constants";
import { NumberField, Preset } from "./Fields";
export const templates = {
  "open-shelf": "オープンシェルフ",
  "simple-box": "シンプルボックス",
  "u-rack": "コの字ラック",
};
export function FurnitureForm({
  f,
  change,
}: {
  f: FurnitureInput;
  change: (v: Partial<FurnitureInput>) => void;
}) {
  const presetId = matchingPresetId(f);
  return (
    <>
      <h2>家具の設計</h2>
      <fieldset>
        <legend>定番DIYを読み込む</legend>
        <div className="choices">
          {FURNITURE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              aria-pressed={preset.id === presetId}
              onClick={() => change({ ...preset.furniture })}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <p className="hint">選ぶと家具の寸法・板厚・組み方をまとめて読み込みます。</p>
      </fieldset>
      <div className="choices">
        {Object.entries(templates).map(([id, name]) => (
          <button
            key={id}
            aria-pressed={id === f.templateId}
            onClick={() =>
              change({ templateId: id as FurnitureInput["templateId"] })
            }
          >
            {name}
          </button>
        ))}
      </div>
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
