import { DEFAULT_FURNITURE, STANDARD_STOCK_BOARDS } from "../domain/constants";
import type {
  CuttingConfig,
  FurnitureInput,
  GrainDirection,
  InputMode,
  PartSpec,
} from "../domain/types";

export interface State {
  mode: InputMode;
  furniture: FurnitureInput;
  parts: PartSpec[];
  config: CuttingConfig;
}

export const STORAGE_KEY = "itadori.v1";

export const initial: State = {
  mode: "furniture",
  furniture: DEFAULT_FURNITURE,
  parts: [],
  config: {
    stockMode: "auto",
    selectedStockId: "hc-910x1820",
    customStockLengthMm: 1820,
    customStockWidthMm: 910,
    kerfMm: 3,
  },
};

const GRAINS: GrainDirection[] = ["long-edge", "short-edge", "free"];

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const oneOf = <T>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;
const num = (v: unknown, fallback: number) =>
  typeof v === "number" && Number.isFinite(v) ? v : fallback;

/** 新規パーツ用ID。crypto.randomUUID は非セキュアコンテキスト（LAN上のhttp等）では使えないためフォールバックする。 */
export function newPartId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  return "p-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
}

function restoreFurniture(v: unknown): FurnitureInput {
  if (!isObj(v)) return initial.furniture;
  const d = initial.furniture;
  return {
    templateId: oneOf(v.templateId, ["open-shelf", "simple-box", "u-rack"] as const, d.templateId),
    widthMm: num(v.widthMm, d.widthMm),
    heightMm: num(v.heightMm, d.heightMm),
    depthMm: num(v.depthMm, d.depthMm),
    thicknessMm: num(v.thicknessMm, d.thicknessMm),
    shelfCount: num(v.shelfCount, d.shelfCount),
    hasBackPanel: typeof v.hasBackPanel === "boolean" ? v.hasBackPanel : d.hasBackPanel,
    joinery: oneOf(v.joinery, ["top-over", "side-through"] as const, d.joinery),
  };
}

function restoreConfig(v: unknown): CuttingConfig {
  if (!isObj(v)) return initial.config;
  const d = initial.config;
  const stockIds = ["custom", ...STANDARD_STOCK_BOARDS.map((b) => b.id)];
  return {
    stockMode: oneOf(v.stockMode, ["auto", "manual"] as const, d.stockMode),
    selectedStockId: oneOf(v.selectedStockId, stockIds, d.selectedStockId),
    customStockLengthMm: num(v.customStockLengthMm, d.customStockLengthMm),
    customStockWidthMm: num(v.customStockWidthMm, d.customStockWidthMm),
    kerfMm: num(v.kerfMm, d.kerfMm),
  };
}

function restoreParts(v: unknown): PartSpec[] {
  if (!Array.isArray(v)) return initial.parts;
  const seen = new Set<string>();
  const parts: PartSpec[] = [];
  for (const p of v) {
    // 寸法や枚数が欠けたパーツは推測で埋めず捨てる（誤った寸法で板を買わせないため）。
    if (
      !isObj(p) ||
      typeof p.name !== "string" ||
      ![p.lengthMm, p.widthMm, p.quantity].every(
        (n) => typeof n === "number" && Number.isFinite(n),
      )
    )
      continue;
    let id = typeof p.id === "string" && p.id ? p.id : newPartId();
    while (seen.has(id)) id = newPartId();
    seen.add(id);
    parts.push({
      id,
      name: p.name,
      lengthMm: p.lengthMm as number,
      widthMm: p.widthMm as number,
      quantity: p.quantity as number,
      grain: oneOf(p.grain, GRAINS, "long-edge"),
    });
  }
  return parts;
}

/**
 * localStorage の保存文字列から状態を復元する（React非依存）。
 * JSONとして壊れていれば初期状態、セクション・項目単位の不整合はその項目だけ初期値に戻す。
 * 空欄の入力（NaN）は JSON 化で null になるため、項目単位で初期値に戻す。
 */
export function parseSavedState(raw: string | null): State {
  if (raw == null) return initial;
  let s: unknown;
  try {
    s = JSON.parse(raw);
  } catch {
    return initial;
  }
  if (!isObj(s)) return initial;
  return {
    mode: oneOf(s.mode, ["furniture", "custom"] as const, initial.mode),
    furniture: restoreFurniture(s.furniture),
    parts: restoreParts(s.parts),
    config: restoreConfig(s.config),
  };
}
