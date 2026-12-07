import { expect, it } from "vitest";
import { DEFAULT_FURNITURE as base } from "../constants";
import { deriveFurniture } from "./templates";
for (const templateId of ["open-shelf", "simple-box", "u-rack"] as const)
  for (const joinery of ["top-over", "side-through"] as const)
    for (const hasBackPanel of [true, false]) {
      it([templateId, joinery, hasBackPanel].join("/"), () => {
        const {
          parts,
          innerDimensions: d,
          errors,
        } = deriveFurniture({ ...base, templateId, joinery, hasBackPanel });
        const rack = templateId === "u-rack",
          cap = joinery === "top-over",
          back = templateId === "simple-box" && hasBackPanel;
        expect(errors).toEqual([]);
        expect(
          parts.map((p) => [p.id, p.lengthMm, p.widthMm, p.quantity]),
        ).toEqual([
          ["top", cap ? 800 : 764, 300, 1],
          ...(rack ? [] : [["bottom", cap ? 800 : 764, 300, 1]]),
          ["side", cap ? (rack ? 882 : 864) : 900, 300, 2],
          ...(templateId === "open-shelf" ? [["shelf", 764, 300, 2]] : []),
          ...(back ? [["back", 764, 864, 1]] : []),
        ]);
        expect(d).toEqual({
          innerWidthMm: 764,
          innerHeightMm: rack ? 882 : 864,
          innerDepthMm: back ? 282 : 300,
          ...(templateId === "open-shelf" ? { shelfClearanceMm: 276 } : {}),
        });
      });
    }
it.each([
  { thicknessMm: 3 },
  { heightMm: 92 },
  { widthMm: 56 },
  { shelfCount: 9 },
  { depthMm: 49 },
])("rejects %o", (patch) =>
  expect(deriveFurniture({ ...base, ...patch }).parts).toEqual([]),
);
