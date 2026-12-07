import { describe, expect, it } from "vitest";
import { packGuillotine } from "./guillotine";
import { STANDARD_STOCK_BOARDS } from "../constants";
import type { GrainDirection, PartSpec, StockBoard } from "../types";
import { checkInvariants, rng } from "./invariants.testutil";

const board = (lengthMm: number, widthMm: number): StockBoard => ({
  id: "t",
  label: "t",
  category: "custom",
  lengthMm,
  widthMm,
});
const B = board(100, 70);
let seq = 0;
const part = (
  l: number,
  w: number,
  q = 1,
  grain: GrainDirection = "free",
  id = "p" + seq++,
): PartSpec => ({ id, name: id, lengthMm: l, widthMm: w, quantity: q, grain });

function pack(parts: PartSpec[], stock: StockBoard, kerf: number) {
  const r = packGuillotine(parts, stock, kerf);
  expect(checkInvariants(r, parts, kerf)).toBeNull();
  return r;
}

describe("切り代（カーフ）", () => {
  it("0 mm 切り代ではパーツを隙間なく並べられる", () => {
    const r = pack([part(50, 70, 2)], B, 0);
    expect(r.totalSheets).toBe(1);
    expect(r.totalCutCount).toBe(1);
    expect(r.sheets[0].offcuts).toEqual([]);
    expect(r.overallUtilizationRate).toBe(1);
  });

  it("パーツ2枚＋切り代がちょうど母材長に一致すれば1枚、0.1 mm 超えれば2枚", () => {
    expect(pack([part(48.5, 70, 2)], B, 3).totalSheets).toBe(1);
    expect(pack([part(48.6, 70, 2)], B, 3).totalSheets).toBe(2);
    expect(pack([part(48.5, 70, 2)], B, 3.1).totalSheets).toBe(2);
  });

  it("余りが切り代以下ならカット線は引くが端材は残さない", () => {
    const r = pack([part(97, 70)], B, 3);
    expect(r.totalCutCount).toBe(1);
    expect(r.sheets[0].offcuts).toEqual([]);
  });

  it("余りが切り代を超えれば、切り代を除いた幅の端材が残る", () => {
    const r = pack([part(96, 70)], B, 3);
    expect(r.sheets[0].offcuts).toEqual([
      { xMm: 99, yMm: 0, lengthMm: 1, widthMm: 70 },
    ]);
  });

  it("母材端にぴったりのパーツはカット不要", () => {
    const r = pack([part(100, 70)], B, 3);
    expect(r.totalCutCount).toBe(0);
    expect(r.sheets[0].offcuts).toEqual([]);
  });

  it("最大切り代 10 mm でも不変条件を満たす", () => {
    pack([part(20, 15, 12), part(30, 10, 5, "long-edge")], B, 10);
  });
});

describe("小数 mm 入力", () => {
  it("0.1 mm 単位のパーツ・母材・切り代を誤差なく扱う", () => {
    const stock = board(100.3, 70.1);
    const parts = [part(33.3, 70.1, 3, "short-edge")];
    const r = pack(parts, stock, 0.1);
    expect(r.totalSheets).toBe(1); // 33.3*3 + 0.1*2 = 100.1 ≤ 100.3
    expect(r.sheets[0].placements.map((p) => p.xMm).sort((a, b) => a - b)).toEqual([
      0, 33.4, 66.8,
    ]);
  });

  it("0.05 mm のような 0.1 mm 未満は 0.1 mm に丸めて計算する", () => {
    const r = pack([part(50, 70, 2)], B, 0.04); // 0.04 → 0.0
    expect(r.kerfMm).toBe(0);
    expect(r.totalSheets).toBe(1);
  });
});

describe("木目方向", () => {
  it("long-edge は入力の辺の順に関係なく長辺を X（木目）に揃える", () => {
    for (const [l, w] of [
      [80, 30],
      [30, 80],
    ]) {
      const p = pack([part(l, w, 1, "long-edge")], B, 3).sheets[0].placements[0];
      expect([p.placedLengthMm, p.placedWidthMm]).toEqual([80, 30]);
      expect(p.rotated).toBe(l < w);
    }
  });

  it("short-edge は短辺を X に揃え、Y に長辺が入らなければ未配置", () => {
    const ok = pack([part(60, 30, 1, "short-edge")], B, 3).sheets[0].placements[0];
    expect([ok.placedLengthMm, ok.placedWidthMm]).toEqual([30, 60]);
    const ng = pack([part(80, 30, 1, "short-edge")], B, 3);
    expect(ng.unplacedParts).toHaveLength(1);
    expect(ng.totalSheets).toBe(0);
  });

  it("free は回転すれば入る場合に回転して配置する", () => {
    const p = pack([part(30, 80, 1, "free")], B, 3).sheets[0].placements[0];
    expect([p.placedLengthMm, p.placedWidthMm, p.rotated]).toEqual([80, 30, true]);
  });

  it("long-edge の正方形パーツは回転扱いにならない", () => {
    const p = pack([part(50, 50, 1, "long-edge")], B, 3).sheets[0].placements[0];
    expect(p.rotated).toBe(false);
  });

  it("母材の長さ・幅を逆に渡しても長辺を X 軸に正規化する", () => {
    const r = pack([part(90, 20, 1, "long-edge")], board(70, 100), 3);
    expect([r.stock.lengthMm, r.stock.widthMm]).toEqual([100, 70]);
    expect(r.unplacedParts).toEqual([]);
  });
});

describe("収まらないパーツ", () => {
  it("1枚の母材に入らないインスタンスだけを未配置にし、他は配置する", () => {
    const big = part(100.1, 70, 2, "free", "big");
    const small = part(40, 30, 3, "free", "small");
    const r = pack([big, small], B, 3);
    expect(r.unplacedParts).toHaveLength(2);
    expect(r.unplacedParts[0]).toEqual({
      partId: "big",
      name: "big",
      lengthMm: 100.1,
      widthMm: 70,
      grain: "free",
      reason: expect.stringContaining("収まりません"),
    });
    expect(r.sheets.flatMap((s) => s.placements)).toHaveLength(3);
  });

  it("全パーツが入らなければシート0枚・歩留まり0", () => {
    const r = pack([part(200, 200, 3)], B, 3);
    expect(r.totalSheets).toBe(0);
    expect(r.overallUtilizationRate).toBe(0);
    expect(r.unplacedParts).toHaveLength(3);
  });

  it("パーツが空なら空の結果を返す", () => {
    const r = pack([], B, 3);
    expect(r.totalSheets).toBe(0);
    expect(r.unplacedParts).toEqual([]);
  });
});

describe("極端なサイズ", () => {
  it("0.1 mm 角の極小パーツ", () => {
    pack([part(0.1, 0.1, 50)], B, 0);
    pack([part(0.1, 0.1, 50)], B, 3);
  });

  it("母材と同寸のパーツは 1枚=1パーツ・カット0・歩留まり100%", () => {
    const r = pack([part(1820, 910, 3, "long-edge")], STANDARD_STOCK_BOARDS[6], 3);
    expect(r.totalSheets).toBe(3);
    expect(r.totalCutCount).toBe(0);
    expect(r.overallUtilizationRate).toBe(1);
  });

  it("10 m 級の巨大な母材でも面積を整数精度で集計する", () => {
    const stock = board(100000, 50000);
    const r = pack([part(33333.3, 16666.7, 9, "long-edge")], stock, 3);
    expect(r.totalStockAreaMm2).toBe(5e9 * r.totalSheets);
  });

  it("細長いパーツ（1820 × 0.1 mm）", () => {
    pack([part(1820, 0.1, 20, "long-edge")], STANDARD_STOCK_BOARDS[3], 3);
  });
});

describe("パーツ上限（500枚）規模", () => {
  it("500枚でも不変条件を満たし、実用的な時間で計算できる", () => {
    const parts = [
      part(300, 150, 200, "long-edge"),
      part(120, 80, 200, "free"),
      part(90, 400, 100, "short-edge"),
    ];
    const start = performance.now();
    const r = pack(parts, STANDARD_STOCK_BOARDS[6], 3);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(r.sheets.flatMap((s) => s.placements)).toHaveLength(500);
  });
});

describe("ランダム入力での不変条件（プロパティテスト）", () => {
  const grains: GrainDirection[] = ["long-edge", "short-edge", "free"];
  const kerfs = [0, 0.1, 1.5, 2, 2.7, 3, 4, 10];
  const r = rng(20261208);
  const tenth = (min: number, max: number) =>
    Math.round((min + r() * (max - min)) * 10) / 10;
  for (let c = 0; c < 150; c++) {
    const stock = board(tenth(200, 2500), tenth(100, 1200));
    const kerf = kerfs[Math.floor(r() * kerfs.length)];
    const parts = Array.from({ length: 1 + Math.floor(r() * 6) }, (_, i) =>
      part(
        tenth(1, stock.lengthMm * 0.9),
        tenth(1, stock.widthMm * 1.1),
        1 + Math.floor(r() * 6),
        grains[Math.floor(r() * 3)],
        "c" + c + "-" + i,
      ),
    );
    it(`case ${c}: ${stock.lengthMm}×${stock.widthMm} kerf ${kerf}`, () => {
      const res = pack(parts, stock, kerf);
      // 面積下限：必要枚数は（配置済み面積 / 母材面積）の切り上げ以上
      const lower = Math.ceil(
        res.totalUsedAreaMm2 / (res.stock.lengthMm * res.stock.widthMm) - 1e-9,
      );
      expect(res.totalSheets).toBeGreaterThanOrEqual(lower);
      // 決定論的
      expect(packGuillotine(parts, stock, kerf)).toEqual(res);
    });
  }
});
