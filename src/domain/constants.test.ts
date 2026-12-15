import { describe, expect, it } from "vitest";
import { DEFAULT_FURNITURE, FEEDBACK_FORM_URL, FURNITURE_PRESETS, KERFS, matchingPresetId, STANDARD_STOCK_BOARDS } from "./constants";
import { packGuillotine } from "./packing/guillotine";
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

  it("3種・ID重複なし・全項目が設計書6.5①どおり", () => {
    expect(FURNITURE_PRESETS.map((p) => p.id)).toEqual(["monitor-stand", "a4-bookshelf", "entryway-rack"]);
    expect(FURNITURE_PRESETS.map((p) => p.furniture)).toEqual([
      expect.objectContaining({ templateId: "u-rack", widthMm: 600, heightMm: 100, depthMm: 220, thicknessMm: 18, joinery: "top-over" }),
      expect.objectContaining({ templateId: "open-shelf", widthMm: 600, heightMm: 1050, depthMm: 280, thicknessMm: 18, shelfCount: 2, joinery: "top-over" }),
      expect.objectContaining({ templateId: "open-shelf", widthMm: 700, heightMm: 450, depthMm: 280, thicknessMm: 18, shelfCount: 1, joinery: "top-over" }),
    ]);
  });

  it.each(FURNITURE_PRESETS.flatMap((p) => KERFS.map((kerf) => [p.label, p.furniture, kerf] as const)))(
    "%s は切り代 %s mm でも入力エラー0件・定番規格のいずれかに全パーツ配置できる",
    (_, furniture, kerfMm) => {
      const derived = deriveFurniture(furniture);
      expect(derived.errors).toEqual([]);
      const plan = { ...initial, furniture, config: { ...initial.config, kerfMm } };
      expect(collectPlanErrors(plan, derived.parts, derived.errors)).toEqual([]);
      const fits = STANDARD_STOCK_BOARDS.filter(
        (stock) => packGuillotine(derived.parts, stock, kerfMm).unplacedParts.length === 0,
      );
      expect(fits.length).toBeGreaterThan(0);
      const recommended = autoSelect(derived.parts, kerfMm).recommended!;
      expect(recommended.stock.category).toBe("standard");
      expect(recommended.unplacedParts).toEqual([]);
    },
  );
});

describe("FEEDBACK_FORM_URL", () => {
  it("設計書6.5③の Google フォーム（https）を指す", () => {
    const url = new URL(FEEDBACK_FORM_URL);
    expect(url.protocol).toBe("https:");
    expect(url.hostname).toBe("docs.google.com");
    expect(url.pathname).toBe("/forms/d/e/1FAIpQLScpZjC9pv_IOYnu7hWTSa5vFRZNa_Jmmc_yvq4xqikgFwQfMA/viewform");
  });
});

describe("matchingPresetId（プリセットの選択表示）", () => {
  it.each(FURNITURE_PRESETS)("$label を読み込んだ直後はそのプリセットが選択中", ({ id, furniture }) => {
    expect(matchingPresetId({ ...furniture })).toBe(id);
  });

  it("既定の設計はどのプリセットにも一致しない", () => {
    expect(matchingPresetId(DEFAULT_FURNITURE)).toBeNull();
  });

  it.each([
    ["widthMm", 601], ["heightMm", 101], ["depthMm", 221], ["thicknessMm", 15],
    ["shelfCount", 1], ["hasBackPanel", true], ["joinery", "side-through"], ["templateId", "simple-box"],
  ] as const)("読込後に %s を変えると選択が外れる", (key, value) => {
    const monitor = FURNITURE_PRESETS[0].furniture;
    expect(matchingPresetId({ ...monitor, [key]: value })).toBeNull();
  });

  it("全項目が一致すれば手入力でも選択表示になる", () => {
    const { furniture } = FURNITURE_PRESETS[1];
    expect(matchingPresetId({ ...DEFAULT_FURNITURE, ...furniture })).toBe("a4-bookshelf");
  });
});
