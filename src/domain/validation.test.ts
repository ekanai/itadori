import { describe, expect, it } from "vitest";
import { collectPlanErrors, isTenthMm, MAX_TOTAL_PARTS, type PlanInput } from "./validation";
import { DEFAULT_FURNITURE } from "./constants";
import { deriveFurniture } from "./furniture/templates";
import type { PartSpec } from "./types";

const config = {
  stockMode: "auto" as const,
  selectedStockId: "hc-910x1820",
  customStockLengthMm: 1820,
  customStockWidthMm: 910,
  kerfMm: 3,
};
const plan = (p: Partial<PlanInput> = {}): PlanInput => ({
  mode: "custom",
  furniture: DEFAULT_FURNITURE,
  parts: [],
  config,
  ...p,
});
const part = (p: Partial<PartSpec> = {}): PartSpec => ({
  id: "a",
  name: "a",
  lengthMm: 100,
  widthMm: 50,
  quantity: 1,
  grain: "long-edge",
  ...p,
});
const errorsFor = (p: PlanInput, parts = p.parts) => collectPlanErrors(p, parts);

describe("isTenthMm", () => {
  it.each([0, 0.1, 1.1, 2.3, 18.1, 0.7, 1819.9, 100000])("%s は 0.1 mm 単位", (n) =>
    expect(isTenthMm(n)).toBe(true),
  );
  it.each([0.05, 1.23, NaN, Infinity, -Infinity])("%s は 0.1 mm 単位ではない", (n) =>
    expect(isTenthMm(n)).toBe(false),
  );
});

describe("collectPlanErrors", () => {
  it(`パーツ総枚数 ${MAX_TOTAL_PARTS} 枚は可、${MAX_TOTAL_PARTS + 1} 枚はエラー`, () => {
    expect(errorsFor(plan({ parts: [part({ quantity: 250 }), part({ id: "b", quantity: 250 })] }))).toEqual([]);
    expect(
      errorsFor(plan({ parts: [part({ quantity: 250 }), part({ id: "b", quantity: 251 })] })).join(),
    ).toContain("500枚まで");
  });

  it("切り代 0〜10 mm（0.1 mm 単位）", () => {
    for (const kerfMm of [0, 0.1, 10]) expect(errorsFor(plan({ config: { ...config, kerfMm } }))).toEqual([]);
    for (const kerfMm of [-0.1, 10.1, 0.05, NaN])
      expect(errorsFor(plan({ config: { ...config, kerfMm } }))).toHaveLength(1);
  });

  it("パーツ：名前空欄・0/負/NaN寸法・0.1未満刻み・小数/0枚はエラー", () => {
    for (const bad of [
      { name: "  " },
      { lengthMm: 0 },
      { widthMm: -1 },
      { lengthMm: NaN },
      { lengthMm: 10.05 },
      { quantity: 0 },
      { quantity: 1.5 },
      { quantity: NaN },
    ])
      expect(errorsFor(plan({ parts: [part(bad)] }))).toHaveLength(1);
  });

  it("自由入力モードの板厚は 4〜50 mm", () => {
    const at = (thicknessMm: number) =>
      errorsFor(plan({ furniture: { ...DEFAULT_FURNITURE, thicknessMm } })).length;
    expect([at(3.9), at(4), at(50), at(50.1), at(NaN)]).toEqual([1, 0, 0, 1, 1]);
  });

  it("家具モードでは板厚範囲エラーを deriveFurniture と重複させない", () => {
    const furniture = { ...DEFAULT_FURNITURE, thicknessMm: 3 };
    const d = deriveFurniture(furniture);
    const errors = collectPlanErrors(plan({ mode: "furniture", furniture }), d.parts, d.errors);
    expect(errors.filter((e) => e.includes("板厚"))).toHaveLength(1);
  });

  it("家具モードの外寸は正の 0.1 mm 単位", () => {
    const furniture = { ...DEFAULT_FURNITURE, widthMm: 800.05 };
    const d = deriveFurniture(furniture);
    expect(collectPlanErrors(plan({ mode: "furniture", furniture }), d.parts, d.errors).join()).toContain("外寸");
  });

  it("手動カスタム規格のときだけ両辺を検証する", () => {
    const bad = { ...config, customStockLengthMm: NaN, customStockWidthMm: 0 };
    expect(errorsFor(plan({ config: bad }))).toEqual([]);
    expect(errorsFor(plan({ config: { ...bad, stockMode: "manual", selectedStockId: "custom" } }))).toHaveLength(1);
  });
});
