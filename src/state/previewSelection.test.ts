import { describe, expect, it } from "vitest";
import {
  activePreviewId,
  NO_PREVIEW,
  planSignature,
  selectPreview,
} from "./previewSelection";
import { deriveFurniture } from "../domain/furniture/templates";
import { DEFAULT_FURNITURE } from "../domain/constants";
import type { PartSpec } from "../domain/types";

const parts: PartSpec[] = [
  { id: "a", name: "天板", lengthMm: 800, widthMm: 300, quantity: 1, grain: "long-edge" },
  { id: "b", name: "側板", lengthMm: 864, widthMm: 300, quantity: 2, grain: "long-edge" },
];
const sig = planSignature(parts, 3);
const selected = selectPreview("hc-910x1820", sig);

describe("比較バーの一時プレビュー選択", () => {
  it("未選択なら常におすすめ（空ID）", () => {
    expect(activePreviewId(NO_PREVIEW, sig)).toBe("");
  });

  it("設計内容が同じ間は選択を保持する", () => {
    expect(activePreviewId(selected, planSignature(parts.map((p) => ({ ...p })), 3))).toBe(
      "hc-910x1820",
    );
  });

  it.each<[string, PartSpec[], number]>([
    ["寸法変更", [{ ...parts[0], lengthMm: 801 }, parts[1]], 3],
    ["枚数変更", [parts[0], { ...parts[1], quantity: 3 }], 3],
    ["木目変更", [{ ...parts[0], grain: "free" }, parts[1]], 3],
    ["パーツ追加", [...parts, { ...parts[0], id: "c" }], 3],
    ["パーツ削除", [parts[0]], 3],
    ["切り代変更", parts, 2],
    ["切り代0", parts, 0],
  ])("%s で自動リセットされる", (_, next, kerf) => {
    expect(activePreviewId(selected, planSignature(next, kerf))).toBe("");
  });

  it("配置結果に影響しないパーツ名・IDの変更ではリセットしない", () => {
    const renamed = parts.map((p, i) => ({ ...p, id: "x" + i, name: p.name + "（改）" }));
    expect(activePreviewId(selected, planSignature(renamed, 3))).toBe("hc-910x1820");
  });

  it("家具の外寸・板厚・テンプレート変更は展開パーツ経由でリセットされる", () => {
    const sigOf = (f: typeof DEFAULT_FURNITURE) => planSignature(deriveFurniture(f).parts, 3);
    const base = sigOf(DEFAULT_FURNITURE);
    const sel = selectPreview("hc-600x1820", base);
    expect(activePreviewId(sel, base)).toBe("hc-600x1820");
    for (const patch of [
      { widthMm: 801 },
      { heightMm: 901 },
      { depthMm: 299 },
      { thicknessMm: 15 },
      { shelfCount: 3 },
      { joinery: "side-through" as const },
      { templateId: "u-rack" as const },
    ])
      expect(activePreviewId(sel, sigOf({ ...DEFAULT_FURNITURE, ...patch }))).toBe("");
  });
});
