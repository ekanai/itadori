import type { AutoSelectResult } from "../domain/types";
export function StockComparisonBar({
  auto,
  selected,
  change,
}: {
  auto: AutoSelectResult;
  selected: string;
  change: (v: string) => void;
}) {
  return (
    <details>
      <summary>定番7規格を比較</summary>
      <p className="hint">規格は、売られている板のサイズです。全パーツを切り出せる組み合わせのうち、買う板の合計面積が最も小さい規格をおすすめします。</p>
      <div className="choices">
        {auto.candidates.map((r) => (
          <button
            key={r.stock.id}
            aria-pressed={selected === r.stock.id}
            onClick={() => change(r.stock.id)}
          >
            {r.stock.label} ·{" "}
            {r.unplacedParts.length ? "未配置あり" : r.totalSheets + "枚"}{" "}
            {auto.recommended === r ? "（おすすめ）" : ""}
          </button>
        ))}
      </div>
    </details>
  );
}
