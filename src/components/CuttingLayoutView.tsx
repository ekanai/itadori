import type { PackingResult } from "../domain/types";
import { SheetDiagramSvg } from "./SheetDiagramSvg";
export function CuttingLayoutView({ r }: { r: PackingResult }) {
  return (
    <>
      <h2>{r.stock.label}</h2>
      <div className="metrics">
        {[
          ["必要枚数", r.totalSheets + " 枚"],
          ["歩留まり", (100 * r.overallUtilizationRate).toFixed(1) + " %"],
          ["カット回数", r.totalCutCount + " 回"],
        ].map(([label, value]) => (
          <div key={label}>
            {label}
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <details className="diagram-guide"><summary>板取り図と歩留まりの見方</summary>
        <p className="hint">板取り図は、買う板のどこから各パーツを切り出すかを示します。破線は切る位置、斜線は切った後に残る板（端材）、矢印は木目の向きです。</p>
        <p className="hint">歩留まりは、買う板の面積のうち、完成パーツに使える割合です。80%なら、残りの20%は端材と、刃で削られる分です。</p>
      </details>
      {!!r.unplacedParts.length && (
        <p role="alert">
          未配置 {r.unplacedParts.length}点：
          {[...new Set(r.unplacedParts.map((p) => p.name))].join("、")}。
          {r.unplacedParts[0].reason}
        </p>
      )}
      {r.sheets.map((s) => (
        <SheetDiagramSvg key={s.sheetIndex} sheet={s} />
      ))}
    </>
  );
}
