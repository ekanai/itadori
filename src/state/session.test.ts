import { describe, expect, it, vi } from "vitest";
import { initial, STORAGE_KEY, type State } from "./persistence";
import { encodeShareHash } from "./shareUrl";
import {
  applyEdit,
  clearShareHash,
  createInitialSession,
  persistSession,
  type StorageLike,
} from "./session";

const own: State = { ...initial, furniture: { ...initial.furniture, widthMm: 777 } };
const shared: State = {
  ...initial,
  mode: "custom",
  parts: [{ id: "x", name: "共有パーツ", lengthMm: 300, widthMm: 200, quantity: 2, grain: "free" }],
};

function memoryStorage(saved: State | null = own) {
  const data = new Map<string, string>();
  if (saved) data.set(STORAGE_KEY, JSON.stringify(saved));
  const storage: StorageLike = {
    getItem: vi.fn((key: string) => data.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => void data.set(key, value)),
  };
  return { storage, data, get: () => storage };
}

describe("共有閲覧時の localStorage 非上書き", () => {
  it("有効な #s= があれば共有設計を一時閲覧し、自分の保存データを読み書きしない", () => {
    const { storage, data, get } = memoryStorage();
    const session = createInitialSession(encodeShareHash(shared)!, get);
    expect(session).toEqual({ state: shared, isSharedView: true });
    expect(persistSession(session, get)).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(JSON.parse(data.get(STORAGE_KEY)!)).toEqual(own);
  });

  it.each(["", "#", "#other=1", "#s=", "#s=%%%", "#s=A", "#s=" + "e30".padEnd(5000, "A")])(
    "無効なハッシュ %j では自分の保存データを復元する",
    (hash) => {
      const session = createInitialSession(hash, memoryStorage().get);
      expect(session).toEqual({ state: own, isSharedView: false });
    },
  );

  it("編集した時点で共有閲覧を終え、その設計を保存する", () => {
    const { storage, data, get } = memoryStorage();
    const viewing = createInitialSession(encodeShareHash(shared)!, get);
    const edited = applyEdit(viewing, (s) => ({ ...s, config: { ...s.config, kerfMm: 2 } }));
    expect(edited.isSharedView).toBe(false);
    expect(edited.state.parts).toEqual(shared.parts);
    expect(persistSession(edited, get)).toBe(true);
    expect(storage.setItem).toHaveBeenCalledTimes(1);
    expect(JSON.parse(data.get(STORAGE_KEY)!).config.kerfMm).toBe(2);
  });

  it("localStorage が使えない・書き込みで例外が出ても落ちない", () => {
    const throwing = () => {
      throw new Error("SecurityError");
    };
    expect(createInitialSession("", throwing)).toEqual({ state: initial, isSharedView: false });
    expect(persistSession({ state: own, isSharedView: false }, throwing)).toBe(false);
    const full: StorageLike = { getItem: () => null, setItem: throwing };
    expect(persistSession({ state: own, isSharedView: false }, () => full)).toBe(false);
  });

  it("#s= のみ履歴を増やさず消し、他のハッシュやクエリは保持する", () => {
    const history = { state: { k: 1 }, replaceState: vi.fn() };
    clearShareHash({ hash: "#s=abc", pathname: "/app/", search: "?q=1" }, history);
    expect(history.replaceState).toHaveBeenCalledWith({ k: 1 }, "", "/app/?q=1");
    history.replaceState.mockClear();
    clearShareHash({ hash: "#other", pathname: "/", search: "" }, history);
    expect(history.replaceState).not.toHaveBeenCalled();
  });
});
