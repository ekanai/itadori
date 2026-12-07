import { useId } from "react";
import type { PackedSheet } from "../domain/types";
export function SheetDiagramSvg({ sheet: s }: { sheet: PackedSheet }) {
  const id = useId(),
    { lengthMm: w, widthMm: h } = s.stock,
    font = w / 53;
  return (
    <figure className="sheet">
      <figcaption>
        <b>板材 {s.sheetIndex + 1}</b>
        <span>
          {w} × {h} mm　→ 木目方向
        </span>
      </figcaption>
      <svg
        role="img"
        aria-label={"板材 " + (s.sheetIndex + 1) + " のカット図"}
        viewBox={[-1, -1, w + 2, h + 2].join(" ")}
      >
        <defs>
          <pattern
            id={id}
            width={font / 2}
            height={font / 2}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={"M0 " + font / 2 + " L" + font / 2 + " 0"}
              stroke="#b8b6a8"
              strokeWidth={1}
            />
          </pattern>
        </defs>
        <rect width={w} height={h} fill={"url(#" + id + ")"} stroke="#36463a" />
        {s.offcuts.map((r, i) => (
          <svg
            key={i}
            x={r.xMm}
            y={r.yMm}
            width={r.lengthMm}
            height={r.widthMm}
          >
            <title>
              端材 {r.lengthMm} × {r.widthMm} mm
            </title>
            {r.lengthMm > font * 5 && r.widthMm > font && (
              <text x="50%" y="52%" textAnchor="middle" fontSize={font * 0.7}>
                端材 {r.lengthMm}×{r.widthMm}
              </text>
            )}
          </svg>
        ))}
        {s.placements.map((p, i) => (
          <svg
            key={i}
            x={p.xMm}
            y={p.yMm}
            width={p.placedLengthMm}
            height={p.placedWidthMm}
          >
            <title>
              {p.name} {p.placedLengthMm} × {p.placedWidthMm} mm
            </title>
            <rect
              width="100%"
              height="100%"
              fill={["#deca9f", "#d5dfc3", "#dfb89b", "#b9cfc7"][i % 4]}
              stroke="#5a594a"
            />
            <g
              textAnchor="middle"
              fontSize={Math.min(
                font,
                p.placedLengthMm / 9,
                p.placedWidthMm / 3,
              )}
            >
              <text x="50%" y="46%">
                {p.name}
              </text>
              <text x="50%" y="70%">
                {p.placedLengthMm} × {p.placedWidthMm}
              </text>
            </g>
          </svg>
        ))}
        {s.cuts.map((c, i) => (
          <line
            key={i}
            x1={c.x1Mm}
            y1={c.y1Mm}
            x2={c.x2Mm}
            y2={c.y2Mm}
            stroke="#713e2d"
            strokeDasharray="5 3"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </figure>
  );
}
