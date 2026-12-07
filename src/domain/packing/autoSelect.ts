import { STANDARD_STOCK_BOARDS } from "../constants";
import type { PartSpec, AutoSelectResult, PackingResult } from "../types";
import { packGuillotine } from "./guillotine";

/**
 * 規格候補の並び順（小さいほど上位）:
 * 1. 全パーツ配置可能を優先（配置不能どうしは未配置数が少ない方を上位）
 * 2. 総板面積が最小
 * 3. 枚数が最小
 * 4. カット回数が最小
 * 完全同点は呼び出し側の安定ソート（STANDARD_STOCK_BOARDS の定義順）に従う。
 */
export function compareCandidates(a: PackingResult, b: PackingResult): number {
  return (
    a.unplacedParts.length - b.unplacedParts.length ||
    a.totalStockAreaMm2 - b.totalStockAreaMm2 ||
    a.totalSheets - b.totalSheets ||
    a.totalCutCount - b.totalCutCount
  );
}

export function autoSelect(parts: PartSpec[], kerf: number): AutoSelectResult {
  const candidates = STANDARD_STOCK_BOARDS.map((s) =>
    packGuillotine(parts, s, kerf),
  ).sort(compareCandidates);
  return {
    candidates,
    recommended:
      (parts.some((p) => p.quantity > 0) &&
        candidates.find((c) => c.unplacedParts.length === 0)) ||
      null,
  };
}
