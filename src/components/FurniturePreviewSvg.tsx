import type { FurnitureInput, FurnitureInnerDimensions } from "../domain/types";
export function FurniturePreviewSvg({
  f,
  d,
}: {
  f: FurnitureInput;
  d: FurnitureInnerDimensions;
}) {
  const { widthMm: w, heightMm: h, thicknessMm: t } = f,
    rack = f.templateId === "u-rack",
    cap = f.joinery === "top-over";
  const sideY = cap ? t : 0,
    sideH = cap ? d.innerHeightMm : h;
  return (
    <figure className="preview">
      <svg
        role="img"
        aria-label="家具の正面図"
        viewBox={[-t, -t, w + 2 * t, h + 2 * t].join(" ")}
      >
        <g fill="#c6a073" stroke="#61492f">
          {f.templateId === "simple-box" && f.hasBackPanel && (
            <rect width={w} height={h} fill="#ead6ba" />
          )}
          {[0, w - t].map((x) => (
            <rect key={x} x={x} y={sideY} width={t} height={sideH} />
          ))}
          {(rack ? [0] : [0, h - t]).map((y) => (
            <rect
              key={y}
              x={cap ? 0 : t}
              y={y}
              width={cap ? w : w - 2 * t}
              height={t}
            />
          ))}
          {f.templateId === "open-shelf" &&
            Array.from({ length: f.shelfCount }, (_, i) => (
              <rect
                key={i}
                x={t}
                y={((i + 1) * (h - t)) / (f.shelfCount + 1)}
                width={w - 2 * t}
                height={t}
              />
            ))}
        </g>
      </svg>
      <figcaption>
        家具の内側の寸法（内寸）<br />幅 × 高さ × 奥行
        <strong>
          {d.innerWidthMm} × {d.innerHeightMm} × {d.innerDepthMm} mm
        </strong>
        {d.shelfClearanceMm !== undefined && (
          <>1段に入る物の高さ {d.shelfClearanceMm} mm</>
        )}
      </figcaption>
    </figure>
  );
}
