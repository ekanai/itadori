import { parseSavedState, type State } from "./persistence";

export const MAX_SHARE_HASH_LENGTH = 4096;
export const MAX_SHARE_PARTS_ROWS = 50;
export const MAX_PART_NAME_LENGTH = 40;

function toBase64Url(binary: string): string {
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** 保存データと同じホワイトリストを通し、共有専用の上限を適用する。 */
function parseSharedState(raw: string): State | null {
  const value: unknown = JSON.parse(raw);
  if (typeof value !== "object" || value === null || Array.isArray(value)) return null;
  // 復元時に不正行が捨てられる前に、生の行数で判定する。
  const parts = (value as Record<string, unknown>).parts;
  if (Array.isArray(parts) && parts.length > MAX_SHARE_PARTS_ROWS) return null;
  const state = parseSavedState(raw);
  return {
    ...state,
    parts: state.parts.map((part) => ({
      ...part,
      name: Array.from(part.name).slice(0, MAX_PART_NAME_LENGTH).join(""),
    })),
  };
}

/** React・DOM非依存。UTF-8のJSONをURL安全なハッシュへ変換する。 */
export function encodeShareHash(state: State): string | null {
  try {
    const normalized = parseSharedState(JSON.stringify(state));
    if (!normalized) return null;
    const bytes = new TextEncoder().encode(JSON.stringify(normalized));
    // Base64化前にも大きすぎる入力を除外する。
    if (3 + Math.ceil(bytes.length * 4 / 3) > MAX_SHARE_HASH_LENGTH) return null;
    const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
    const hash = "#s=" + toBase64Url(binary);
    return hash.length <= MAX_SHARE_HASH_LENGTH ? hash : null;
  } catch {
    return null;
  }
}

export function decodeShareHash(hash: string): State | null {
  if (!hash.startsWith("#s=") || hash.length > MAX_SHARE_HASH_LENGTH) return null;
  const encoded = hash.slice(3);
  if (!/^[A-Za-z0-9_-]+$/.test(encoded)) return null;
  try {
    const binary = atob(encoded.replace(/-/g, "+").replace(/_/g, "/"));
    if (toBase64Url(binary) !== encoded) return null;
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return parseSharedState(raw);
  } catch {
    return null;
  }
}
