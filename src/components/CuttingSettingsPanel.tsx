import type { CuttingConfig } from "../domain/types";
import { STANDARD_STOCK_BOARDS, KERFS } from "../domain/constants";
import { NumberField, Preset } from "./Fields";
export function CuttingSettingsPanel({
  c,
  change,
}: {
  c: CuttingConfig;
  change: (v: Partial<CuttingConfig>) => void;
}) {
  return (
    <section>
      <h2>板材・カット設定</h2>
      <label>
        板材の選び方
        <select
          value={c.stockMode}
          onChange={(e) =>
            change({ stockMode: e.target.value as CuttingConfig["stockMode"] })
          }
        >
          <option value="auto">自動おすすめ（定番7規格）</option>
          <option value="manual">手動指定</option>
        </select>
      </label>
      {c.stockMode === "manual" && (
        <>
          <label>
            板材規格
            <select
              value={c.selectedStockId}
              onChange={(e) => change({ selectedStockId: e.target.value })}
            >
              {STANDARD_STOCK_BOARDS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
              <option value="custom">カスタム規格</option>
            </select>
          </label>
          {c.selectedStockId === "custom" && (
            <div className="fields">
              {(["customStockLengthMm", "customStockWidthMm"] as const).map(
                (k, i) => (
                  <NumberField
                    key={k}
                    label={["板の長さ mm", "板の幅 mm"][i]}
                    value={c[k]}
                    onChange={(v) => change({ [k]: v })}
                  />
                ),
              )}
            </div>
          )}
        </>
      )}
      <Preset
        label="切り代 mm"
        value={c.kerfMm}
        options={KERFS}
        onChange={(kerfMm) => change({ kerfMm })}
      />
      <p className="hint">切り代は、のこぎりの刃で削られる幅です。切り代が3 mmなら、100 mmの板を2枚並べて取るには最低203 mm必要です。お店に頼むときは、そのお店の刃幅に合わせてください。</p>
    </section>
  );
}
