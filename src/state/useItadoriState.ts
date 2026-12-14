import { useState, useEffect, useCallback, type SetStateAction } from "react";
import { initial, parseSavedState, STORAGE_KEY, type State } from "./persistence";
import { decodeShareHash } from "./shareUrl";

export { initial, type State };

function restore(): State {
  try {
    return parseSavedState(localStorage.getItem(STORAGE_KEY));
  } catch {
    // プライベートモード等で localStorage 自体にアクセスできない場合
    return initial;
  }
}

export function useItadoriState() {
  const [{ state, isSharedView }, setSession] = useState(() => {
    const shared = decodeShareHash(window.location.hash);
    return { state: shared ?? restore(), isSharedView: shared !== null };
  });
  const [savedState, setSavedState] = useState<State | null>(null);
  useEffect(() => {
    if (isSharedView) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setSavedState(state);
    } catch {
      setSavedState(null);
    }
  }, [state, isSharedView]);

  // 設計の編集は必ずこの入口を通す。プレビュー・印刷・URLコピーは保存を開始しない。
  const set = useCallback((next: SetStateAction<State>) => {
    clearShareHash();
    setSession((previous) => ({
      state: typeof next === "function" ? next(previous.state) : next,
      isSharedView: false,
    }));
  }, []);
  const returnToOwnDesign = useCallback(() => {
    clearShareHash();
    setSession({ state: restore(), isSharedView: false });
  }, []);
  return { state, set, saved: !isSharedView && savedState === state, isSharedView, returnToOwnDesign };
}

function clearShareHash() {
  if (window.location.hash.startsWith("#s=")) {
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + window.location.search,
    );
  }
}
