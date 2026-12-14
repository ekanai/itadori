import { describe, expect, it } from "vitest";
import { FURNITURE_PRESETS } from "./constants";
import { deriveFurniture } from "./furniture/templates";
import { autoSelect } from "./packing/autoSelect";
import { collectPlanErrors } from "./validation";
import { initial } from "../state/persistence";

describe("定番DIYプリセット", () => {
  it.each(FURNITURE_PRESETS)("$label は入力エラーなく定番規格に配置できる", ({ furniture }) => {
    const derived = deriveFurniture(furniture);
    expect(collectPlanErrors({ ...initial, furniture }, derived.parts, derived.errors)).toEqual([]);
    const result = autoSelect(derived.parts, initial.config.kerfMm).recommended;
    expect(result).not.toBeNull();
    expect(result!.unplacedParts).toEqual([]);
  });

  it("モニター台は300×910の1枚、本棚と玄関ラックは指定の内寸になる", () => {
    const [monitor, bookshelf, entryway] = FURNITURE_PRESETS.map(({ furniture }) => deriveFurniture(furniture));
    const result = autoSelect(monitor.parts, 3).recommended!;
    expect(result.stock.id).toBe("hc-300x910");
    expect(result.totalSheets).toBe(1);
    expect(bookshelf.innerDimensions.shelfClearanceMm).toBe(326);
    expect(entryway.innerDimensions).toMatchObject({ innerWidthMm: 664, shelfClearanceMm: 198 });
  });
});
