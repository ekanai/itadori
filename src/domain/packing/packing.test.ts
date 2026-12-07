import { expect, it } from "vitest";
import { packGuillotine } from "./guillotine";
import { autoSelect } from "./autoSelect";
import type { PartSpec, StockBoard } from "../types";
const stock: StockBoard = {
  id: "test",
  label: "test",
  category: "custom",
  lengthMm: 100,
  widthMm: 70,
};
const part = (
  l: number,
  w: number,
  q = 1,
  grain: PartSpec["grain"] = "free",
): PartSpec => ({
  id: grain,
  name: grain,
  lengthMm: l,
  widthMm: w,
  quantity: q,
  grain,
});
it("fits exact edges, clips kerf at the boundary and preserves decimal gaps", () => {
  expect(packGuillotine([part(100, 70)], stock, 3).totalCutCount).toBe(0);
  expect(packGuillotine([part(99, 70)], stock, 3).sheets[0].offcuts).toEqual(
    [],
  );
  expect(packGuillotine([part(49.2, 70, 2)], stock, 1.6).totalSheets).toBe(1);
  expect(packGuillotine([part(49.2, 70, 2)], stock, 1.7).totalSheets).toBe(2);
});
it("keeps every instance within bounds, with grain alignment and kerf between parts", () => {
  const r = packGuillotine(
    [
      part(20, 40, 7, "long-edge"),
      part(12, 35, 8, "short-edge"),
      part(40, 18, 6),
    ],
    stock,
    3,
  );
  expect(r.sheets.flatMap((s) => s.placements)).toHaveLength(21);
  for (const s of r.sheets)
    for (const [i, p] of s.placements.entries()) {
      const { xMm: x, yMm: y, placedLengthMm: w, placedWidthMm: h } = p;
      expect(x >= 0 && y >= 0 && x + w <= 100 && y + h <= 70).toBe(true);
      if (p.grain !== "free") expect(w > h).toBe(p.grain === "long-edge");
      for (const b of s.placements.slice(i + 1))
        expect(
          x + w + 3 <= b.xMm ||
            b.xMm + b.placedLengthMm + 3 <= x ||
            y + h + 3 <= b.yMm ||
            b.yMm + b.placedWidthMm + 3 <= y,
        ).toBe(true);
    }
});
it("ranks complete plans by total area then sheet count", () => {
  const r = autoSelect([part(300, 910, 2, "long-edge")], 3);
  expect(r.candidates).toHaveLength(7);
  expect(r.recommended?.totalStockAreaMm2).toBe(546000);
  expect(r.recommended?.totalSheets).toBe(2);
  expect(autoSelect([part(2000, 100)], 3).recommended).toBeNull();
  expect(
    packGuillotine([part(80, 30, 2, "short-edge")], stock, 3).unplacedParts,
  ).toHaveLength(2);
});

it("replays every cut across a complete remaining rectangle and recovers the parts and offcuts", () => {
  const r = packGuillotine(
    [part(14, 31, 7), part(12, 18, 4, "short-edge")],
    stock,
    2,
  );
  for (const sheet of r.sheets) {
    const leaves = [[0, 0, 100, 70]];
    for (const c of sheet.cuts) {
      const vertical = c.orientation === "vertical";
      const i = leaves.findIndex(([x, y, w, h]) =>
        vertical
          ? y === c.y1Mm && y + h === c.y2Mm && x < c.x1Mm && c.x1Mm < x + w
          : x === c.x1Mm && x + w === c.x2Mm && y < c.y1Mm && c.y1Mm < y + h,
      );
      expect(i).toBeGreaterThanOrEqual(0);
      const [[x, y, w, h]] = leaves.splice(i, 1);
      const a = c.x1Mm - x,
        b = c.y1Mm - y;
      const children = vertical
        ? [
            [x, y, a, h],
            [x + a + 2, y, w - a - 2, h],
          ]
        : [
            [x, y, w, b],
            [x, y + b + 2, w, h - b - 2],
          ];
      leaves.push(...children.filter((rect) => rect[2] > 0 && rect[3] > 0));
    }
    const finished = [
      ...sheet.placements.map((p) => [
        p.xMm,
        p.yMm,
        p.placedLengthMm,
        p.placedWidthMm,
      ]),
      ...sheet.offcuts.map((p) => [p.xMm, p.yMm, p.lengthMm, p.widthMm]),
    ];
    expect(leaves.sort()).toEqual(finished.sort());
  }
});
