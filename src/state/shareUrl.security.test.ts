import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { initial, type State } from "./persistence";
import {
  decodeShareHash,
  encodeShareHash,
  MAX_PART_NAME_LENGTH,
  MAX_SHARE_HASH_LENGTH,
  MAX_SHARE_PARTS_ROWS,
} from "./shareUrl";
import { FURNITURE_PRESETS } from "../domain/constants";
import { collectPlanErrors } from "../domain/validation";
import { PartsTable } from "../components/PartsEditor";

const b64url = (bytes: Uint8Array) =>
  "#s=" + btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rawHash = (raw: string) => b64url(new TextEncoder().encode(raw));

const part = (over: Partial<State["parts"][number]> = {}): State["parts"][number] => ({
  id: "p", name: "板", lengthMm: 300, widthMm: 200, quantity: 1, grain: "free", ...over,
});
const custom = (parts: State["parts"]): State => ({ ...initial, mode: "custom", parts });

describe("shareUrl 往復一致", () => {
  it.each(FURNITURE_PRESETS)("プリセット $label を往復できる", ({ furniture }) => {
    const state = { ...initial, furniture };
    expect(decodeShareHash(encodeShareHash(state)!)).toEqual(state);
  });

  it("小数・0・境界値・多言語名を含む設計を往復できる", () => {
    const state: State = {
      ...custom([part({ id: "α", name: "ﾃｽﾄ 天板 Ω 🪵", lengthMm: 0.1, widthMm: 1820.5 }), part({ id: "β", quantity: 500 })]),
      config: { ...initial.config, kerfMm: 0, stockMode: "manual", selectedStockId: "custom", customStockWidthMm: 455.5 },
    };
    expect(decodeShareHash(encodeShareHash(state)!)).toEqual(state);
  });
});

describe("4096文字境界", () => {
  /** id長を変えて、エンコード結果の長さが target 以下で最大になる状態を探す。 */
  function stateWithHashLength(target: number) {
    let best: { state: State; length: number } | null = null;
    for (let n = 1; n < 4096; n++) {
      const state = custom([part({ id: "i".repeat(n) })]);
      const length = 3 + Math.ceil(new TextEncoder().encode(JSON.stringify(state)).length * 4 / 3);
      if (length > target) return { best: best!, over: state };
      best = { state, length };
    }
    throw new Error("unreachable");
  }

  it("エンコード結果が上限ちょうど以内なら成功し、1バイト増えると null", () => {
    const { best, over } = stateWithHashLength(MAX_SHARE_HASH_LENGTH);
    const hash = encodeShareHash(best.state)!;
    expect(hash.length).toBe(best.length);
    expect(hash.length).toBeGreaterThanOrEqual(MAX_SHARE_HASH_LENGTH - 2);
    expect(hash.length).toBeLessThanOrEqual(MAX_SHARE_HASH_LENGTH);
    expect(decodeShareHash(hash)).toEqual(best.state);
    expect(encodeShareHash(over)).toBeNull();
  });

  it("4096文字（正規のBase64URLになり得ない長さ）と4097文字以上は内容に関係なく拒否する", () => {
    expect(decodeShareHash("#s=" + "A".repeat(4093))).toBeNull();
    expect(decodeShareHash("#s=" + "e30" + "A".repeat(4094))).toBeNull();
    expect(decodeShareHash("#s=" + "A".repeat(1_000_000))).toBeNull();
  });
});

describe("50行境界", () => {
  const rows = (n: number) => JSON.stringify({ mode: "custom", parts: Array.from({ length: n }, () => 0) });

  it(`${MAX_SHARE_PARTS_ROWS}行は許容、${MAX_SHARE_PARTS_ROWS + 1}行は不正行でも途中で切らず無効`, () => {
    expect(decodeShareHash(rawHash(rows(MAX_SHARE_PARTS_ROWS)))).toEqual({ ...initial, mode: "custom" });
    expect(decodeShareHash(rawHash(rows(MAX_SHARE_PARTS_ROWS + 1)))).toBeNull();
  });

  it("有効な短いパーツ行でも51行のエンコードは null", () => {
    const parts = Array.from({ length: MAX_SHARE_PARTS_ROWS + 1 }, (_, i) => part({ id: String(i), name: "" }));
    expect(encodeShareHash(custom(parts))).toBeNull();
  });

  it("実際のパーツ行は4096文字上限が先に効く（50行は上限の緩い防御線）", () => {
    let fits = 0;
    while (encodeShareHash(custom(Array.from({ length: fits + 1 }, (_, i) => part({ id: String(i) }))))) fits++;
    expect(fits).toBeGreaterThan(20);
    expect(fits).toBeLessThan(MAX_SHARE_PARTS_ROWS);
  });
});

describe("パーツ名40文字境界", () => {
  const decodeName = (name: string) => decodeShareHash(rawHash(JSON.stringify(custom([part({ name })]))))?.parts[0].name;

  it.each([
    ["ASCII 40", "a".repeat(40), "a".repeat(40)],
    ["ASCII 41", "a".repeat(41), "a".repeat(40)],
    ["全角 40", "棚".repeat(40), "棚".repeat(40)],
    ["全角 41", "棚".repeat(41), "棚".repeat(40)],
    ["サロゲートペア 40", "🪵".repeat(40), "🪵".repeat(40)],
    ["サロゲートペア 41", "🪵".repeat(41), "🪵".repeat(40)],
  ])("%s", (_, name, expected) => {
    expect(decodeName(name)).toBe(expected);
    expect(Array.from(expected)).toHaveLength(MAX_PART_NAME_LENGTH);
    expect(decodeShareHash(encodeShareHash(custom([part({ name })]))!)?.parts[0].name).toBe(expected);
  });
});

describe("不正入力への耐性", () => {
  it.each([
    ["標準Base64の + / =", "#s=e30+", "#s=e3/=", "#s=e30="],
    ["空白・改行・%エンコード", "#s=e3 0", "#s=e3\n0", "#s=%65%33%30"],
    ["非ASCII", "#s=ｅ30", "#s=e30🪵"],
    ["接頭辞の大文字・前置き", "#S=e30", "s=e30", " #s=e30", "##s=e30"],
  ])("%s を拒否する", (_, ...hashes) => {
    for (const hash of hashes) expect(decodeShareHash(hash)).toBeNull();
  });

  it.each([
    ["過長表現（overlong）", [0x7b, 0xc0, 0xaf, 0x7d]],
    ["単独サロゲート", [0x7b, 0x22, 0xed, 0xa0, 0x80, 0x22, 0x3a, 0x31, 0x7d]],
    ["途中で切れたマルチバイト", [0x7b, 0x7d, 0xe6, 0xa3]],
    ["範囲外（F5以上）", [0x7b, 0x7d, 0xf5, 0x80, 0x80, 0x80]],
  ])("不正なUTF-8（%s）を拒否する", (_, bytes) => {
    expect(decodeShareHash(b64url(Uint8Array.from(bytes)))).toBeNull();
  });

  it.each(["", " ", "{", "}", "{}}", "{\"a\":}", "true", "\"{}\"", "NaN", "{'mode':'custom'}"])(
    "不正・非オブジェクトのJSON %j を拒否する",
    (raw) => expect(decodeShareHash(rawHash(raw))).toBeNull(),
  );

  it("深いネストや巨大な数値でも例外を投げず、計算前の入力チェックで止まる", () => {
    expect(() => decodeShareHash(rawHash("[".repeat(3000)))).not.toThrow();
    const decoded = decodeShareHash(rawHash(JSON.stringify(custom([part({ lengthMm: 1e308, quantity: 1e9 })]))))!;
    expect(decoded.parts[0].quantity).toBe(1e9);
    expect(collectPlanErrors(decoded, decoded.parts)).not.toEqual([]);
  });

  it("__proto__ 等を含めてもプロトタイプ汚染せず、スキーマ外キーは捨てる", () => {
    const raw = '{"__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},"mode":"custom",' +
      '"parts":[{"__proto__":{"polluted":1},"id":"a","name":"x","lengthMm":1,"widthMm":1,"quantity":1,"grain":"free"}]}';
    const decoded = decodeShareHash(rawHash(raw))!;
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.keys(decoded).sort()).toEqual(["config", "furniture", "mode", "parts"]);
    expect(Object.keys(decoded.parts[0]).sort()).toEqual(["grain", "id", "lengthMm", "name", "quantity", "widthMm"]);
  });
});

describe("XSS文字列の混入", () => {
  const payloads = [
    "<script>alert(1)</script>",
    "<img src=x onerror=alert(1)>",
    "\"><svg onload=alert(1)>",
    "javascript:alert(1)",
    "</td><a href=x>",
  ];

  it.each(payloads)("%j はただの文字列として復元され、描画時にエスケープされる", (name) => {
    const decoded = decodeShareHash(encodeShareHash(custom([part({ name })]))!)!;
    expect(decoded.parts[0].name).toBe(name);
    const html = renderToStaticMarkup(createElement(PartsTable, { parts: decoded.parts }));
    expect(html).not.toMatch(/<(script|img|svg|a)\b/i);
    expect(html).toContain(name.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"));
  });

  it("ハッシュ自体に生のHTMLを入れても Base64URL 検証で拒否する", () => {
    expect(decodeShareHash("#s=<script>alert(1)</script>")).toBeNull();
    expect(decodeShareHash('#s="><img src=x onerror=alert(1)>')).toBeNull();
  });
});
