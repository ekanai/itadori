import { Layers, Printer, RotateCcw } from "lucide-react";
import type { InputMode } from "../domain/types";
export function Header({
  mode,
  change,
  reset,
  printable,
}: {
  mode: InputMode;
  change: (m: InputMode) => void;
  reset: () => void;
  printable: boolean;
}) {
  return (
    <header>
      <b className="brand">
        <Layers /> itadori
      </b>
      <nav>
        {(["furniture", "custom"] as const).map((m, i) => (
          <button key={m} aria-pressed={mode === m} onClick={() => change(m)}>
            {["かんたん家具設計", "自由パーツ入力"][i]}
          </button>
        ))}
      </nav>
      <div className="actions">
        <button onClick={reset}>
          <RotateCcw size={15} /> 初期化
        </button>
        <button
          className="primary"
          disabled={!printable}
          onClick={() => window.print()}
        >
          <Printer size={16} /> カット依頼表を印刷
        </button>
      </div>
    </header>
  );
}
