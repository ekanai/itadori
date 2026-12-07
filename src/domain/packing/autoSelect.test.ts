import { describe, expect, it } from "vitest";
import { autoSelect, compareCandidates } from "./autoSelect";
import { packGuillotine } from "./guillotine";
import { STANDARD_STOCK_BOARDS } from "../constants";
import type { PackingResult, PartSpec } from "../types";
import { checkInvariants } from "./invariants.testutil";

const part = (
  l: number,
  w: number,
  q = 1,
  grain: PartSpec["grain"] = "long-edge",
  id = "p",
): PartSpec => ({ id, name: id, lengthMm: l, widthMm: w, quantity: q, grain });

const fake = (p: Partial<PackingResult> & { unplaced?: number }): PackingResult => ({
  stock: STANDARD_STOCK_BOARDS[0],
  kerfMm: 3,
  sheets: [],
  unplacedParts: Array.from({ length: p.unplaced ?? 0 }, () => ({
    partId: "x",
    name: "x",
    lengthMm: 1,
    widthMm: 1,
    grain: "free" as const,
    reason: "",
  })),
  totalSheets: 1,
  totalStockAreaMm2: 100,
  totalUsedAreaMm2: 0,
  totalWasteAreaMm2: 0,
  overallUtilizationRate: 0,
  totalCutCount: 0,
  ...p,
});

describe("compareCandidates のタイブレーク", () => {
  it("全配置可能 > 総面積最小 > 枚数最小 > カット回数最小 の優先順", () => {
    const placeable = fake({ totalStockAreaMm2: 999 });
    const unplaced = fake({ unplaced: 1, totalStockAreaMm2: 1 });
    expect(compareCandidates(placeable, unplaced)).toBeLessThan(0);

    const small = fake({ totalStockAreaMm2: 100, totalSheets: 9, totalCutCount: 99 });
    const large = fake({ totalStockAreaMm2: 101, totalSheets: 1, totalCutCount: 0 });
    expect(compareCandidates(small, large)).toBeLessThan(0);

    const fewSheets = fake({ totalSheets: 1, totalCutCount: 99 });
    const manySheets = fake({ totalSheets: 2, totalCutCount: 0 });
    expect(compareCandidates(fewSheets, manySheets)).toBeLessThan(0);

    const fewCuts = fake({ totalCutCount: 3 });
    const manyCuts = fake({ totalCutCount: 4 });
    expect(compareCandidates(fewCuts, manyCuts)).toBeLessThan(0);
    expect(compareCandidates(fewCuts, fake({ totalCutCount: 3 }))).toBe(0);
  });

  it("配置不能どうしは未配置数が少ない方を上位にする", () => {
    expect(
      compareCandidates(
        fake({ unplaced: 1, totalStockAreaMm2: 999 }),
        fake({ unplaced: 5, totalStockAreaMm2: 1 }),
      ),
    ).toBeLessThan(0);
  });
});

describe("autoSelect（定番7規格）", () => {
  it("総面積が同点なら枚数の少ない規格を推奨する（300×910×2枚 vs 300×1820×1枚）", () => {
    // 900+3+900=1803 ≤ 1820 → 300×1820 なら1枚。300×910 なら2枚。どちらも 546,000 mm²
    const r = autoSelect([part(900, 300, 2)], 3);
    expect(r.recommended?.stock.id).toBe("hc-300x1820");
    expect(r.recommended?.totalSheets).toBe(1);
    const alt = r.candidates.find((c) => c.stock.id === "hc-300x910")!;
    expect(alt.totalStockAreaMm2).toBe(r.recommended!.totalStockAreaMm2);
    expect(alt.totalSheets).toBe(2);
  });

  it("総面積最小の全配置可能な規格を推奨し、候補はスコア順に並ぶ", () => {
    const parts = [part(764, 300, 2, "long-edge", "a"), part(864, 300, 2, "long-edge", "b")];
    const r = autoSelect(parts, 3);
    expect(r.candidates).toHaveLength(7);
    for (let i = 1; i < r.candidates.length; i++)
      expect(compareCandidates(r.candidates[i - 1], r.candidates[i])).toBeLessThanOrEqual(0);
    const feasible = r.candidates.filter((c) => !c.unplacedParts.length);
    expect(r.recommended).toBe(feasible[0]);
    expect(r.recommended!.totalStockAreaMm2).toBe(
      Math.min(...feasible.map((c) => c.totalStockAreaMm2)),
    );
    for (const c of r.candidates) expect(checkInvariants(c, parts, 3)).toBeNull();
  });

  it("どの規格にも入らないパーツがあれば recommended は null、候補は未配置数順", () => {
    const parts = [part(2000, 100, 1, "long-edge", "big"), part(500, 400, 3, "long-edge", "mid")];
    const r = autoSelect(parts, 3);
    expect(r.recommended).toBeNull();
    const counts = r.candidates.map((c) => c.unplacedParts.length);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    // 幅450以上の板なら mid は入るので、最上位は未配置1点（big のみ）
    expect(counts[0]).toBe(1);
  });

  it("パーツが空なら recommended は null", () => {
    expect(autoSelect([], 3).recommended).toBeNull();
  });

  it("切り代を大きくすると1枚に入らなくなり推奨が変わる", () => {
    // 906+3+906=1815 ≤ 1820 → 300×1820×1枚
    expect(autoSelect([part(906, 300, 2)], 3).recommended?.stock.id).toBe("hc-300x1820");
    // 906+10+906=1822 > 1820 → どの規格も2枚。同面積546,000の300×910×2枚が最上位
    const r = autoSelect([part(906, 300, 2)], 10);
    expect(r.recommended?.stock.id).toBe("hc-300x910");
    expect(r.recommended?.totalSheets).toBe(2);
  });

  it("500枚規模でも7規格すべて計算できる", () => {
    const parts = [part(300, 150, 250, "long-edge", "a"), part(120, 80, 250, "free", "b")];
    const start = performance.now();
    const r = autoSelect(parts, 3);
    expect(performance.now() - start).toBeLessThan(5000);
    expect(r.recommended).not.toBeNull();
  });
});

describe("不変条件チェッカー自体の検出力", () => {
  const stock = STANDARD_STOCK_BOARDS[0];
  const parts = [part(200, 100, 4, "long-edge")];
  const base = () => structuredClone(packGuillotine(parts, stock, 3));

  it("正常な結果は通る", () => {
    expect(checkInvariants(base(), parts, 3)).toBeNull();
  });
  it("切り代不足を検出する", () => {
    const r = base();
    const [a, b] = r.sheets[0].placements;
    b.xMm = a.xMm + a.placedLengthMm + 1;
    b.yMm = a.yMm;
    expect(checkInvariants(r, parts, 3)).not.toBeNull();
  });
  it("枠外を検出する", () => {
    const r = base();
    r.sheets[0].placements[0].xMm = 900;
    expect(checkInvariants(r, parts, 3)).not.toBeNull();
  });
  it("木目違反を検出する", () => {
    const r = base();
    const p = r.sheets[0].placements[0];
    [p.placedLengthMm, p.placedWidthMm] = [p.placedWidthMm, p.placedLengthMm];
    expect(checkInvariants(r, parts, 3)).not.toBeNull();
  });
  it("端から端まで通らない（非ギロチン）カットを検出する", () => {
    const r = base();
    const c = r.sheets[0].cuts[0];
    if (c.orientation === "vertical") c.y2Mm -= 1;
    else c.x2Mm -= 1;
    expect(checkInvariants(r, parts, 3)).not.toBeNull();
  });
});
