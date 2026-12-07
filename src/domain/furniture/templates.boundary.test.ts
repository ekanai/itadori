import { describe, expect, it } from "vitest";
import { DEFAULT_FURNITURE as base } from "../constants";
import { deriveFurniture } from "./templates";
import type { FurnitureInput, PartSpec } from "../types";

const templates = ["open-shelf", "simple-box", "u-rack"] as const;
const joineries = ["top-over", "side-through"] as const;
const get = (parts: PartSpec[], id: string) => parts.find((p) => p.id === id);
const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * 展開パーツを実際に組み立てたときの外寸・内寸を、パーツ寸法だけから再計算する。
 * 入力の外寸と一致すれば「木工として矛盾しない」とみなす。
 */
function assemble(f: FurnitureInput, parts: PartSpec[]) {
  const t = f.thicknessMm;
  const top = get(parts, "top")!,
    side = get(parts, "side")!,
    bottom = get(parts, "bottom");
  const cap = f.joinery === "top-over";
  const width = cap ? top.lengthMm : top.lengthMm + 2 * t;
  const sideBetweenTopAndBottom = cap; // 被せ：側板は天板（と底板）の間
  const height = sideBetweenTopAndBottom
    ? side.lengthMm + t + (bottom ? t : 0)
    : side.lengthMm;
  return {
    width: r1(width),
    height: r1(height),
    depth: Math.max(...parts.filter((p) => p.id !== "back").map((p) => p.widthMm)),
    innerWidth: r1(width - 2 * t),
  };
}

describe("家具展開：組み立て整合性（板厚・テンプレート・組み方の全組合せ）", () => {
  const thicknesses = [4, 12, 15, 18, 18.5, 24, 50];
  for (const templateId of templates)
    for (const joinery of joineries)
      for (const thicknessMm of thicknesses)
        for (const hasBackPanel of [false, true]) {
          const f: FurnitureInput = {
            ...base,
            templateId,
            joinery,
            thicknessMm,
            hasBackPanel,
            widthMm: 600.5,
            heightMm: 1200,
            depthMm: 295.5,
            shelfCount: 3,
          };
          it(`${templateId}/${joinery}/t=${thicknessMm}/back=${hasBackPanel}`, () => {
            const { parts, innerDimensions: d, errors } = deriveFurniture(f);
            expect(errors).toEqual([]);
            const t = thicknessMm;
            const a = assemble(f, parts);
            expect(a.width).toBe(600.5);
            expect(a.height).toBe(1200);
            expect(a.depth).toBe(295.5);
            expect(d.innerWidthMm).toBe(r1(600.5 - 2 * t));
            expect(a.innerWidth).toBe(d.innerWidthMm);
            // 部材数
            const count = (id: string) => get(parts, id)?.quantity ?? 0;
            expect(count("top")).toBe(1);
            expect(count("side")).toBe(2);
            expect(count("bottom")).toBe(templateId === "u-rack" ? 0 : 1);
            expect(count("shelf")).toBe(templateId === "open-shelf" ? 3 : 0);
            const back = templateId === "simple-box" && hasBackPanel;
            expect(count("back")).toBe(back ? 1 : 0);
            // 棚板・背板は側板の内側に入る
            if (count("shelf")) expect(get(parts, "shelf")!.lengthMm).toBe(d.innerWidthMm);
            if (back) {
              const b = get(parts, "back")!;
              expect([b.lengthMm, b.widthMm]).toEqual([d.innerWidthMm, r1(1200 - 2 * t)]);
              expect(d.innerDepthMm).toBe(r1(295.5 - t));
            } else expect(d.innerDepthMm).toBe(295.5);
            // 内寸高さ
            expect(d.innerHeightMm).toBe(r1(1200 - (templateId === "u-rack" ? 1 : 2) * t));
            if (templateId === "open-shelf")
              expect(d.shelfClearanceMm).toBe(r1((1200 - 5 * t) / 4));
            else expect(d.shelfClearanceMm).toBeUndefined();
            // 全パーツ：正の寸法・既定の木目
            for (const p of parts) {
              expect(p.lengthMm).toBeGreaterThan(0);
              expect(p.widthMm).toBeGreaterThan(0);
              expect(p.grain).toBe("long-edge");
            }
          });
        }
});

describe("家具展開：棚枚数", () => {
  it("棚0枚なら中間棚板なし・1段高さ=内寸高さ", () => {
    const { parts, innerDimensions: d } = deriveFurniture({ ...base, shelfCount: 0 });
    expect(get(parts, "shelf")).toBeUndefined();
    expect(d.shelfClearanceMm).toBe(d.innerHeightMm);
  });
  it("棚8枚は許可、1段高さは小数第1位で丸める", () => {
    const { parts, innerDimensions: d, errors } = deriveFurniture({
      ...base,
      heightMm: 901,
      shelfCount: 8,
    });
    expect(errors).toEqual([]);
    expect(get(parts, "shelf")!.quantity).toBe(8);
    expect(d.shelfClearanceMm).toBe(r1((901 - 10 * 18) / 9)); // 80.111.. → 80.1
  });
  it.each([9, -1, 1.5, NaN])("棚 %s 枚はエラー", (shelfCount) => {
    const r = deriveFurniture({ ...base, shelfCount });
    expect(r.errors).toContain("中間棚板は0〜8枚です");
    expect(r.parts).toEqual([]);
  });
  it("棚板枚数はオープンシェルフ以外では無視する", () => {
    expect(deriveFurniture({ ...base, templateId: "simple-box", shelfCount: 99 }).errors).toEqual([]);
  });
  it("背板フラグはシンプルボックス以外では無視する", () => {
    for (const templateId of ["open-shelf", "u-rack"] as const) {
      const r = deriveFurniture({ ...base, templateId, hasBackPanel: true });
      expect(get(r.parts, "back")).toBeUndefined();
      expect(r.innerDimensions.innerDepthMm).toBe(base.depthMm);
    }
  });
});

describe("家具展開：バリデーション境界（0.1 mm 刻み）", () => {
  const ok = (patch: Partial<FurnitureInput>) =>
    expect(deriveFurniture({ ...base, ...patch }).errors).toEqual([]);
  const ng = (patch: Partial<FurnitureInput>) => {
    const r = deriveFurniture({ ...base, ...patch });
    expect(r.errors.length).toBeGreaterThan(0);
    expect(r.parts).toEqual([]);
  };

  it("板厚 4〜50 mm", () => {
    ng({ thicknessMm: 3.9 });
    ok({ thicknessMm: 4 });
    ok({ thicknessMm: 50 });
    ng({ thicknessMm: 50.1 });
  });
  it("奥行 50〜2000 mm", () => {
    ng({ depthMm: 49.9 });
    ok({ depthMm: 50 });
    ok({ depthMm: 2000 });
    ng({ depthMm: 2000.1 });
  });
  it("幅は 2t+20 mm を超える必要がある", () => {
    ng({ widthMm: 56 });
    ok({ widthMm: 56.1 });
  });
  it("高さ：シンプルボックス 2t+20 / コの字 t+20 を超える必要がある", () => {
    ng({ templateId: "simple-box", heightMm: 56 });
    ok({ templateId: "simple-box", heightMm: 56.1 });
    ng({ templateId: "u-rack", heightMm: 38 });
    ok({ templateId: "u-rack", heightMm: 38.1 });
  });
  it("未入力（NaN）・Infinity はエラー", () => {
    ng({ widthMm: NaN });
    ng({ heightMm: Infinity });
    ng({ thicknessMm: NaN });
  });

  it("オープンシェルフ高さ (n+2)t+20 の境界を全板厚(0.1刻み)×全棚数で浮動小数点誤差なく判定", () => {
    const failures: string[] = [];
    for (let T = 40; T <= 500; T++)
      for (let n = 0; n <= 8; n++) {
        const t = T / 10;
        const boundary = ((n + 2) * T + 200) / 10;
        const at = deriveFurniture({ ...base, thicknessMm: t, shelfCount: n, heightMm: boundary });
        const above = deriveFurniture({
          ...base,
          thicknessMm: t,
          shelfCount: n,
          heightMm: (((n + 2) * T + 201) / 10),
          widthMm: 2000,
        });
        if (!at.errors.includes("高さを大きくしてください")) failures.push(`at t=${t} n=${n}`);
        if (above.errors.includes("高さを大きくしてください")) failures.push(`above t=${t} n=${n}`);
        if (!above.errors.length && above.innerDimensions.shelfClearanceMm! <= 0)
          failures.push(`clearance t=${t} n=${n}`);
      }
    expect(failures).toEqual([]);
  });

  it("幅 2t+20 の境界を全板厚(0.1刻み)で判定", () => {
    const failures: number[] = [];
    for (let T = 40; T <= 500; T++) {
      const at = deriveFurniture({ ...base, thicknessMm: T / 10, widthMm: (2 * T + 200) / 10, heightMm: 2000 });
      const above = deriveFurniture({ ...base, thicknessMm: T / 10, widthMm: (2 * T + 201) / 10, heightMm: 2000 });
      if (!at.errors.length || above.errors.length) failures.push(T / 10);
      // 最小幅でも棚板・天板の長さは正
      for (const p of above.parts) if (p.lengthMm <= 0) failures.push(T / 10);
    }
    expect(failures).toEqual([]);
  });
});
