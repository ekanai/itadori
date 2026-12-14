import { useState, useEffect, useCallback, type SetStateAction } from "react";
import { initial, type State } from "./persistence";
import {
  applyEdit,
  clearShareHash,
  createInitialSession,
  persistSession,
  restoreOwnState,
} from "./session";

export { initial, type State };

const storage = () => window.localStorage;

export function useItadoriState() {
  const [session, setSession] = useState(() =>
    createInitialSession(window.location.hash, storage),
  );
  const { state, isSharedView } = session;
  const [savedState, setSavedState] = useState<State | null>(null);
  useEffect(() => {
    if (session.isSharedView) return;
    setSavedState(persistSession(session, storage) ? session.state : null);
  }, [session]);

  // 設計の編集は必ずこの入口を通す。プレビュー・印刷・URLコピーは保存を開始しない。
  const set = useCallback((next: SetStateAction<State>) => {
    clearShareHash(window.location, window.history);
    setSession((previous) => applyEdit(previous, next));
  }, []);
  const returnToOwnDesign = useCallback(() => {
    clearShareHash(window.location, window.history);
    setSession({ state: restoreOwnState(storage), isSharedView: false });
  }, []);
  return { state, set, saved: !isSharedView && savedState === state, isSharedView, returnToOwnDesign };
}
