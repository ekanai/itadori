import type { PartSpec } from "../domain/types";
import { grainLabels, NumberField } from "./Fields";
import { newPartId } from "../state/persistence";
export function PartsTable({ parts }: { parts: PartSpec[] }) {
  return (
    <table>
      <thead>
        <tr>
          {["パーツ", "切った後の寸法 mm", "枚数", "木目"].map((t) => (
            <th key={t}>{t}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {parts.map((p) => (
          <tr key={p.id}>
            <td>{p.name}</td>
            <td>
              {p.lengthMm} × {p.widthMm}
            </td>
            <td>{p.quantity}</td>
            <td>{grainLabels[p.grain]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
export function PartsEditor({
  parts,
  change,
}: {
  parts: PartSpec[];
  change: (v: PartSpec[]) => void;
}) {
  const update = (id: string, patch: Partial<PartSpec>) =>
    change(parts.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  return (
    <>
      <h2>自由パーツ入力</h2>
      <details><summary>木目の向きの選び方</summary>
        <p className="hint">木目は板の表面に見える筋の向きです。たとえば600 × 200 mmの板なら、「長辺固定」は600 mmの辺に、「短辺固定」は200 mmの辺に筋が沿います。向きを気にしない場合は「回転自由」を選ぶと、90度回した配置も試せます。</p>
      </details>
      {parts.map((p) => (
        <fieldset key={p.id}>
          <label>
            パーツ名
            <input
              value={p.name}
              onChange={(e) => update(p.id, { name: e.target.value })}
            />
          </label>
          <div className="fields">
            {(["lengthMm", "widthMm", "quantity"] as const).map((k, i) => (
              <NumberField
                key={k}
                label={["長さ mm", "幅 mm", "枚数"][i]}
                step={i === 2 ? 1 : 0.1}
                value={p[k]}
                onChange={(v) => update(p.id, { [k]: v })}
              />
            ))}
          </div>
          <label>
            木目
            <select
              value={p.grain}
              onChange={(e) =>
                update(p.id, { grain: e.target.value as PartSpec["grain"] })
              }
            >
              {Object.entries(grainLabels).map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button onClick={() => change(parts.filter((a) => a.id !== p.id))}>
            削除
          </button>
        </fieldset>
      ))}
      <button
        onClick={() =>
          change([
            ...parts,
            {
              id: newPartId(),
              name: "パーツ " + (parts.length + 1),
              lengthMm: 300,
              widthMm: 150,
              quantity: 1,
              grain: "long-edge",
            },
          ])
        }
      >
        ＋ パーツを追加
      </button>
    </>
  );
}
