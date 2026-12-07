import { describe, expect, it } from "vitest";
import { initial, newPartId, parseSavedState, type State } from "./persistence";

const valid: State = {
  mode: "custom",
  furniture: {
    templateId: "simple-box",
    widthMm: 600.5,
    heightMm: 400,
    depthMm: 300,
    thicknessMm: 15,
    shelfCount: 0,
    hasBackPanel: true,
    joinery: "side-through",
  },
  parts: [
    { id: "a", name: "天板", lengthMm: 600, widthMm: 300, quantity: 1, grain: "long-edge" },
    { id: "b", name: "側板", lengthMm: 370, widthMm: 300, quantity: 2, grain: "free" },
  ],
  config: {
    stockMode: "manual",
    selectedStockId: "custom",
    customStockLengthMm: 1200,
    customStockWidthMm: 450.5,
    kerfMm: 0,
  },
};

describe("parseSavedState", () => {
  it("正常な保存データは往復で一致する", () => {
    expect(parseSavedState(JSON.stringify(valid))).toEqual(valid);
  });

  it.each([null, "", "{", "null", "[]", "42", '"str"', "true", "undefined"])(
    "壊れた/空の保存データ %j は初期状態",
    (raw) => expect(parseSavedState(raw)).toEqual(initial),
  );

  it("セクションが欠けていても他のセクションは復元する", () => {
    const { parts: _p, ...rest } = valid;
    const r = parseSavedState(JSON.stringify(rest));
    expect(r.parts).toEqual([]);
    expect(r.furniture).toEqual(valid.furniture);
    expect(r.config).toEqual(valid.config);
  });

  it("不正な列挙値は該当項目だけ初期値に戻す", () => {
    const r = parseSavedState(
      JSON.stringify({
        ...valid,
        mode: "admin",
        furniture: { ...valid.furniture, templateId: "sofa", joinery: 1 },
        config: { ...valid.config, stockMode: "x", selectedStockId: "hc-999" },
      }),
    );
    expect(r.mode).toBe(initial.mode);
    expect(r.furniture.templateId).toBe(initial.furniture.templateId);
    expect(r.furniture.joinery).toBe(initial.furniture.joinery);
    expect(r.furniture.widthMm).toBe(600.5);
    expect(r.config.stockMode).toBe("auto");
    expect(r.config.selectedStockId).toBe(initial.config.selectedStockId);
    expect(r.config.kerfMm).toBe(0);
  });

  it("空欄入力（NaN→JSONでnull）や文字列の数値は項目単位で初期値に戻す", () => {
    const state = { ...valid, furniture: { ...valid.furniture, widthMm: NaN, depthMm: "300" } };
    const r = parseSavedState(JSON.stringify(state));
    expect(r.furniture.widthMm).toBe(initial.furniture.widthMm);
    expect(r.furniture.depthMm).toBe(initial.furniture.depthMm);
    expect(r.furniture.heightMm).toBe(400);
  });

  it("hasBackPanel が真偽値でなければ初期値", () => {
    const r = parseSavedState(
      JSON.stringify({ ...valid, furniture: { ...valid.furniture, hasBackPanel: "yes" } }),
    );
    expect(r.furniture.hasBackPanel).toBe(false);
  });

  it("寸法・枚数が欠けたパーツや null 要素は捨て、木目不正は long-edge に戻す", () => {
    const r = parseSavedState(
      JSON.stringify({
        ...valid,
        parts: [
          null,
          42,
          { id: "x", name: "欠損", lengthMm: null, widthMm: 1, quantity: 1, grain: "free" },
          { id: "y", name: 5, lengthMm: 1, widthMm: 1, quantity: 1, grain: "free" },
          { id: "z", name: "木目不正", lengthMm: 10, widthMm: 5, quantity: 1, grain: "diag" },
        ],
      }),
    );
    expect(r.parts).toEqual([
      { id: "z", name: "木目不正", lengthMm: 10, widthMm: 5, quantity: 1, grain: "long-edge" },
    ]);
  });

  it("重複・欠損IDは新しいIDを振って全パーツを残す", () => {
    const p = valid.parts[0];
    const r = parseSavedState(
      JSON.stringify({ ...valid, parts: [p, { ...p }, { ...p, id: undefined }] }),
    );
    expect(r.parts).toHaveLength(3);
    expect(new Set(r.parts.map((q) => q.id)).size).toBe(3);
    expect(r.parts[0].id).toBe("a");
  });

  it("parts が配列でなければ空", () => {
    expect(parseSavedState(JSON.stringify({ ...valid, parts: { a: 1 } })).parts).toEqual([]);
  });

  it("余計なキーは捨てる（スキーマ外データを状態に持ち込まない）", () => {
    const r = parseSavedState(JSON.stringify({ ...valid, evil: 1, furniture: { ...valid.furniture, x: 1 } }));
    expect(r).toEqual(valid);
  });
});

describe("newPartId", () => {
  it("crypto.randomUUID が無い環境（非セキュアコンテキスト）でも一意なIDを返す", () => {
    const original = globalThis.crypto;
    Object.defineProperty(globalThis, "crypto", { value: {}, configurable: true });
    try {
      const ids = new Set(Array.from({ length: 200 }, newPartId));
      expect(ids.size).toBe(200);
    } finally {
      Object.defineProperty(globalThis, "crypto", { value: original, configurable: true });
    }
  });
});
