import { describe, expect, it } from "vitest";
import { DEFAULT_FURNITURE, FURNITURE_PRESETS } from "../domain/constants";
import { nextBasePresetIdOnEdit, resolvePresetStatus } from "./presetStatus";

describe("resolvePresetStatus（見本エリアの3状態導出）", () => {
  const [monitor, bookshelf, entryway] = FURNITURE_PRESETS;

  it("初期状態（既定設計・basePresetIdなし）は none", () => {
    expect(resolvePresetStatus(DEFAULT_FURNITURE, null)).toEqual({
      kind: "none",
    });
  });

  it.each(FURNITURE_PRESETS)(
    "$label を読み込んだ直後は applied",
    (preset) => {
      expect(
        resolvePresetStatus({ ...preset.furniture }, preset.id),
      ).toEqual({ kind: "applied", preset });
    },
  );

  it("リロード後（basePresetId=null）でも全項目一致なら applied", () => {
    expect(resolvePresetStatus({ ...monitor.furniture }, null)).toEqual({
      kind: "applied",
      preset: monitor,
    });
  });

  it("モニター台読込後に基本の形をオープンシェルフへ変えると modified（モニター台ベース）", () => {
    const edited = { ...monitor.furniture, templateId: "open-shelf" as const };
    expect(resolvePresetStatus(edited, monitor.id)).toEqual({
      kind: "modified",
      preset: monitor,
    });
  });

  it("モニター台読込後に幅を変更すると modified、見本に戻すと applied へ復帰", () => {
    const edited = { ...monitor.furniture, widthMm: 650 };
    expect(resolvePresetStatus(edited, monitor.id)).toEqual({
      kind: "modified",
      preset: monitor,
    });
    expect(resolvePresetStatus({ ...monitor.furniture }, monitor.id)).toEqual({
      kind: "applied",
      preset: monitor,
    });
  });

  it("別見本（A4本棚）に完全一致させた場合はそちらが applied になる", () => {
    expect(
      resolvePresetStatus({ ...bookshelf.furniture }, monitor.id),
    ).toEqual({
      kind: "applied",
      preset: bookshelf,
    });
  });

  it("初期化（basePresetId=null かつ既定設計）で none に戻る", () => {
    expect(resolvePresetStatus(DEFAULT_FURNITURE, null)).toEqual({
      kind: "none",
    });
  });

  it("未知の basePresetId が渡されても安全に none にフォールバックする", () => {
    expect(resolvePresetStatus(DEFAULT_FURNITURE, "unknown-preset")).toEqual({
      kind: "none",
    });
  });

  it("玄関ラックの寸法変更でも modified を返す", () => {
    const edited = { ...entryway.furniture, depthMm: 300 };
    expect(resolvePresetStatus(edited, entryway.id)).toEqual({
      kind: "modified",
      preset: entryway,
    });
  });
});

describe("nextBasePresetIdOnEdit（編集時のベースID引き継ぎ）", () => {
  const [monitor, bookshelf] = FURNITURE_PRESETS;

  it("既定設計（base=null）からの編集では null のまま", () => {
    expect(nextBasePresetIdOnEdit(DEFAULT_FURNITURE, null)).toBeNull();
  });

  it("リロード直後（base=null だがモニター台と一致中）に編集すると monitor-stand を引き継ぐ", () => {
    expect(nextBasePresetIdOnEdit({ ...monitor.furniture }, null)).toBe(
      monitor.id,
    );
  });

  it("すでに modified（モニター台ベース）の状態でさらに編集しても monitor-stand を維持", () => {
    const edited = { ...monitor.furniture, templateId: "open-shelf" as const };
    expect(nextBasePresetIdOnEdit(edited, monitor.id)).toBe(monitor.id);
  });

  it("手入力で別見本（A4本棚）に一致した直後に編集すると a4-bookshelf へ更新される", () => {
    expect(
      nextBasePresetIdOnEdit({ ...bookshelf.furniture }, monitor.id),
    ).toBe(bookshelf.id);
  });
});
