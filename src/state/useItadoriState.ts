import { useState, useEffect } from "react";
import { initial, parseSavedState, STORAGE_KEY, type State } from "./persistence";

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
  const [state, set] = useState(restore);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [state]);
  return { state, set, saved };
}
