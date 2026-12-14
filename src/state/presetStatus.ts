import type { FurnitureInput } from "../domain/types";
import { FURNITURE_PRESETS, matchingPresetId } from "../domain/constants";

export type PresetStatus =
  | { kind: "applied"; preset: (typeof FURNITURE_PRESETS)[number] }
  | { kind: "modified"; preset: (typeof FURNITURE_PRESETS)[number] }
  | { kind: "none" };

/**
 * 現在の家具入力と直近に適用した見本ID（非永続のUI状態）から、見本エリアの3状態を導出する。
 * 1. 全項目が一致する見本があれば "applied"
 * 2. 一致しないが、見本を読み込んだ後に調整中であれば "modified"
 * 3. どちらでもなければ "none"
 */
export function resolvePresetStatus(
  furniture: FurnitureInput,
  basePresetId: string | null,
): PresetStatus {
  const matchedId = matchingPresetId(furniture);
  if (matchedId) {
    const preset = FURNITURE_PRESETS.find((p) => p.id === matchedId);
    if (preset) return { kind: "applied", preset };
  }
  if (basePresetId) {
    const preset = FURNITURE_PRESETS.find((p) => p.id === basePresetId);
    if (preset) return { kind: "modified", preset };
  }
  return { kind: "none" };
}

/**
 * 見本一致中の家具を編集したときに、リロード・共有URL直後でも無言解除せず
 * 「ベースに調整中」へ引き継ぐための次ベースIDを返す。
 */
export function nextBasePresetIdOnEdit(
  prevFurniture: FurnitureInput,
  basePresetId: string | null,
): string | null {
  return matchingPresetId(prevFurniture) ?? basePresetId;
}
