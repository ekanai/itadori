import type {
  CuttingConfig,
  FurnitureInput,
  InputMode,
  PartSpec,
} from "./types";

/** 同期計算でブラウザが固まらないよう、1設計あたりのパーツ総枚数の上限。 */
export const MAX_TOTAL_PARTS = 500;
export const KERF_MIN_MM = 0;
export const KERF_MAX_MM = 10;
export const THICKNESS_MIN_MM = 4;
export const THICKNESS_MAX_MM = 50;

/** 0.1 mm 単位で表せる有限値か（浮動小数点の表現誤差は許容する）。 */
export function isTenthMm(n: number): boolean {
  if (!Number.isFinite(n)) return false;
  const tenths = n * 10;
  return (
    Number.isSafeInteger(Math.round(tenths)) &&
    Math.abs(tenths - Math.round(tenths)) < 1e-6
  );
}

/** 0.1 mm 単位で表せる正の寸法か。 */
export const isPositiveTenthMm = (n: number) => isTenthMm(n) && n > 0;

export const totalQuantity = (parts: PartSpec[]) =>
  parts.reduce((sum, p) => sum + (Number.isFinite(p.quantity) ? p.quantity : 0), 0);

export interface PlanInput {
  mode: InputMode;
  furniture: FurnitureInput;
  parts: PartSpec[];
  config: CuttingConfig;
}

/**
 * 板取り計算の前に必要な入力チェック（UI非依存）。
 * - `parts` は計算対象のパーツ（家具モードなら展開結果、自由入力ならユーザー入力）。
 * - 家具モードでは `deriveFurniture` の errors を `furnitureErrors` で受け取り、重複メッセージを出さない。
 */
export function collectPlanErrors(
  plan: PlanInput,
  parts: PartSpec[],
  furnitureErrors: string[] = [],
): string[] {
  const { mode, furniture: f, config: c } = plan;
  const furnitureMode = mode === "furniture";
  const errors = furnitureMode ? [...furnitureErrors] : [];
  const push = (e: string) => {
    if (!errors.includes(e)) errors.push(e);
  };
  if (
    parts.some(
      (p) =>
        !p.name.trim() ||
        ![p.lengthMm, p.widthMm].every(isPositiveTenthMm) ||
        !Number.isInteger(p.quantity) ||
        p.quantity < 1,
    )
  )
    push("名前、正の寸法（0.1 mm単位）、1以上の整数枚数を入力してください。");
  if (totalQuantity(parts) > MAX_TOTAL_PARTS)
    push(`一度に計算できるパーツは${MAX_TOTAL_PARTS}枚までです。`);
  if (
    !isTenthMm(c.kerfMm) ||
    c.kerfMm < KERF_MIN_MM ||
    c.kerfMm > KERF_MAX_MM
  )
    push(
      `切り代は${KERF_MIN_MM}〜${KERF_MAX_MM} mmを0.1 mm単位で入力してください。`,
    );
  // 家具モードの板厚範囲は deriveFurniture が検証するため、ここでは 0.1 mm 単位のみ確認する。
  if (
    !isPositiveTenthMm(f.thicknessMm) ||
    (!furnitureMode &&
      (f.thicknessMm < THICKNESS_MIN_MM || f.thicknessMm > THICKNESS_MAX_MM))
  )
    push(
      `板厚は${THICKNESS_MIN_MM}〜${THICKNESS_MAX_MM} mmを0.1 mm単位で入力してください。`,
    );
  const outer = [f.widthMm, f.heightMm, f.depthMm];
  // 未入力（NaN等）は deriveFurniture の「寸法を入力してください」で案内済み
  if (
    furnitureMode &&
    outer.every(Number.isFinite) &&
    !outer.every(isPositiveTenthMm)
  )
    push("外寸は0.1 mm単位の正の値で入力してください。");
  if (
    c.stockMode === "manual" &&
    c.selectedStockId === "custom" &&
    ![c.customStockLengthMm, c.customStockWidthMm].every(isPositiveTenthMm)
  )
    push("カスタム規格の両辺を0.1 mm単位で入力してください。");
  return errors;
}
