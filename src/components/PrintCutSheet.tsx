import type { PackingResult, PartSpec } from "../domain/types";
import { PartsTable } from "./PartsEditor";
import { SheetDiagramSvg } from "./SheetDiagramSvg";
import { Disclaimer } from "./Disclaimer";
export function PrintCutSheet({
  r,
  parts,
  thickness,
}: {
  r: PackingResult;
  parts: PartSpec[];
  thickness: number;
}) {
  return (
    <article className="print-sheet">
      <h1>木材カット依頼表</h1>
      <p>
        {r.stock.label} ／ {r.totalSheets}枚 ／ 板厚 {thickness} mm ／ 切り代{" "}
        {r.kerfMm} mm
      </p>
      <PartsTable parts={parts} />
      {r.sheets.map((s) => (
        <SheetDiagramSvg key={s.sheetIndex} sheet={s} />
      ))}
      <Disclaimer />
    </article>
  );
}
