import { useState } from "react";

/**
 * 数値入力欄。入力途中の文字列を保持し、0 は「0」と表示する（切り代0 mm・棚0枚が空欄に見えない）。
 * 空欄は 0 ではなく NaN として親へ渡し、入力チェックで「未入力」として止める。
 */
export function NumberField({
  label,
  value,
  onChange,
  step = 0.1,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
}) {
  const [draft, setDraft] = useState(() =>
    Number.isFinite(value) ? String(value) : "",
  );
  // 親側の値がプリセット等で変わったら表示を合わせる（入力途中の "1." などは保持）
  const parsed = draft.trim() === "" ? NaN : Number(draft);
  const synced =
    Object.is(parsed, value) || (Number.isNaN(parsed) && Number.isNaN(value));
  const shown = synced ? draft : Number.isFinite(value) ? String(value) : "";
  return (
    <label>
      {label}
      <input
        type="number"
        step={step}
        inputMode="decimal"
        value={shown}
        placeholder="未入力"
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          onChange(text.trim() === "" ? NaN : Number(text));
        }}
      />
    </label>
  );
}
export function Preset({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: number[];
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <NumberField {...{ label, value, onChange }} />
      <div className="choices">
        {options.map((n) => (
          <button
            key={n}
            aria-pressed={value === n}
            onClick={() => onChange(n)}
          >
            {n} mm
          </button>
        ))}
      </div>
    </div>
  );
}
export const grainLabels = {
  "long-edge": "長辺固定",
  "short-edge": "短辺固定",
  free: "回転自由",
};
