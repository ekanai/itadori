import { describe, expect, it } from "vitest";
import { initial, type State } from "./persistence";
import { decodeShareHash, encodeShareHash } from "./shareUrl";

function rawHash(raw: string): string {
  const binary = Array.from(new TextEncoder().encode(raw), (byte) => String.fromCharCode(byte)).join("");
  return "#s=" + btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const custom: State = {
  ...initial,
  mode: "custom",
  furniture: { ...initial.furniture, thicknessMm: 15 },
  parts: [
    { id: "a", name: "天板🪵", lengthMm: 600.5, widthMm: 220, quantity: 1, grain: "free" },
    { id: "b", name: "側板", lengthMm: 82, widthMm: 220, quantity: 2, grain: "short-edge" },
  ],
  config: { ...initial.config, stockMode: "manual", selectedStockId: "custom", kerfMm: 0 },
};

describe("設計シェアURL", () => {
  it.each([initial, custom])("家具・自由パーツの設計をUTF-8で往復できる", (state) => {
    const hash = encodeShareHash(state);
    expect(hash).toMatch(/^#s=[A-Za-z0-9_-]+$/);
    expect(decodeShareHash(hash!)).toEqual(state);
  });

  it.each(["", "#other=abc", "#s=", "#s=A", "#s=%%%", "#s=e30=", "#s=e31", "#s=_w", "#s=4oI"])(
    "接頭辞・Base64URL・UTF-8が不正な %j を拒否する",
    (hash) => expect(decodeShareHash(hash)).toBeNull(),
  );

  it.each(["{", "null", "[]", "42", '"text"'])("JSONの破損・非オブジェクト %j を拒否する", (raw) => {
    expect(decodeShareHash(rawHash(raw))).toBeNull();
  });

  it("ハッシュ上限内の4095文字を許容し、4097文字は拒否する", () => {
    const within = rawHash("{}".padEnd(3069, " "));
    const over = rawHash("{}".padEnd(3070, " "));
    expect(within).toHaveLength(4095);
    expect(over).toHaveLength(4097);
    expect(decodeShareHash(within)).toEqual(initial);
    expect(decodeShareHash(over)).toBeNull();
    // 4096文字はペイロード長が4n+1となり、正規のBase64URLにならない。
    expect(decodeShareHash(within + "A")).toBeNull();
  });

  it("エンコード結果が4096文字を超える場合はnull", () => {
    expect(encodeShareHash({ ...custom, parts: [{ ...custom.parts[0], id: "a".repeat(4096) }] })).toBeNull();
  });

  it("復元で除去される行も数え、50行は許容・51行は拒否する", () => {
    expect(decodeShareHash(rawHash(JSON.stringify({ parts: Array(50).fill(null) })))).toEqual(initial);
    expect(decodeShareHash(rawHash(JSON.stringify({ parts: Array(51).fill(null) })))).toBeNull();
    expect(encodeShareHash({ ...custom, parts: Array(51).fill(custom.parts[0]) })).toBeNull();
  });

  it("名前は40文字まで保持し、41文字以上は送受信とも切り詰める（絵文字も壊さない）", () => {
    const name = "棚".repeat(39) + "🪵";
    const state = { ...custom, parts: [{ ...custom.parts[0], name: name + "余分" }] };
    expect(decodeShareHash(rawHash(JSON.stringify(state)))?.parts[0].name).toBe(name);
    expect(decodeShareHash(encodeShareHash(state)!)?.parts[0].name).toBe(name);
    expect(state.parts[0].name).toBe(name + "余分");
    expect(decodeShareHash(encodeShareHash({ ...state, parts: [{ ...state.parts[0], name }] })!)?.parts[0].name).toBe(name);
  });

  it("保存データと同じ項目別フォールバック・ホワイトリスト・ID重複排除を使う", () => {
    const part = { ...custom.parts[0], grain: "unknown", extra: true };
    const decoded = decodeShareHash(rawHash(JSON.stringify({
      ...custom,
      mode: "unknown",
      furniture: { ...custom.furniture, widthMm: "600", heightMm: 700, extra: true },
      parts: [part, part],
      extra: true,
    })))!;
    expect(decoded.mode).toBe(initial.mode);
    expect(decoded.furniture.widthMm).toBe(initial.furniture.widthMm);
    expect(decoded.furniture.heightMm).toBe(700);
    expect(decoded.parts[0].grain).toBe("long-edge");
    expect(new Set(decoded.parts.map((p) => p.id)).size).toBe(2);
    expect(decoded).not.toHaveProperty("extra");
    expect(decoded.furniture).not.toHaveProperty("extra");
    expect(decoded.parts[0]).not.toHaveProperty("extra");
  });
});
