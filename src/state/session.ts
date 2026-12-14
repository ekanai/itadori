import { initial, parseSavedState, STORAGE_KEY, type State } from "./persistence";
import { decodeShareHash } from "./shareUrl";

/** React・DOM非依存にするための最小インターフェース（テストでスタブ可能）。 */
export type StorageLike = Pick<Storage, "getItem" | "setItem">;
export interface LocationLike {
  hash: string;
  pathname: string;
  search: string;
}
export type HistoryLike = Pick<History, "state" | "replaceState">;

export interface Session {
  state: State;
  /** 共有URL（#s=...）の一時閲覧中。true の間は localStorage へ書き込まない。 */
  isSharedView: boolean;
}

/** 自分の保存データを復元する。localStorage 自体が使えない場合は初期状態。 */
export function restoreOwnState(getStorage: () => StorageLike): State {
  try {
    return parseSavedState(getStorage().getItem(STORAGE_KEY));
  } catch {
    // プライベートモード等で localStorage 自体にアクセスできない場合
    return initial;
  }
}

/** 起動時の状態。有効な共有ハッシュがあれば一時閲覧、なければ保存データ。 */
export function createInitialSession(hash: string, getStorage: () => StorageLike): Session {
  const shared = decodeShareHash(hash);
  return shared
    ? { state: shared, isSharedView: true }
    : { state: restoreOwnState(getStorage), isSharedView: false };
}

/**
 * 状態を保存する。共有閲覧中は訪問者自身の保存データを守るため何もしない。
 * 戻り値は保存に成功したかどうか。
 */
export function persistSession(session: Session, getStorage: () => StorageLike): boolean {
  if (session.isSharedView) return false;
  try {
    getStorage().setItem(STORAGE_KEY, JSON.stringify(session.state));
    return true;
  } catch {
    return false;
  }
}

/** 設計の編集。共有閲覧を終了し、以後は保存対象になる。 */
export function applyEdit(previous: Session, next: State | ((state: State) => State)): Session {
  return {
    state: typeof next === "function" ? next(previous.state) : next,
    isSharedView: false,
  };
}

/** アドレスバーの #s=... を履歴を増やさずに消す（他のハッシュは触らない）。 */
export function clearShareHash(location: LocationLike, history: HistoryLike): void {
  if (location.hash.startsWith("#s=")) {
    history.replaceState(history.state, "", location.pathname + location.search);
  }
}
