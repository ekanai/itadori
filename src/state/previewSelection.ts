import type { PartSpec } from "../domain/types";

/**
 * 比較バーの「一時プレビュー」選択（React非依存）。
 * 選択は、それを選んだ時点の設計内容のシグネチャと一緒に保持し、
 * 設計内容（外寸・板厚・テンプレート→展開パーツ、自由入力パーツ、切り代）が変わったら無効化して
 * 最新のおすすめ規格へ自動的に戻す。
 */
export interface PreviewSelection {
  stockId: string;
  signature: string;
}

export const NO_PREVIEW: PreviewSelection = { stockId: "", signature: "" };

/**
 * 板取り結果に影響する設計内容だけからシグネチャを作る。
 * パーツ名やIDの変更（配置結果に影響しない）ではリセットしない。
 */
export function planSignature(parts: PartSpec[], kerfMm: number): string {
  return JSON.stringify([
    kerfMm,
    parts.map((p) => [p.lengthMm, p.widthMm, p.quantity, p.grain]),
  ]);
}

export const selectPreview = (
  stockId: string,
  signature: string,
): PreviewSelection => ({ stockId, signature });

/** 現在の設計内容で有効なプレビュー規格ID（無効なら ""＝おすすめ規格を表示）。 */
export function activePreviewId(
  selection: PreviewSelection,
  signature: string,
): string {
  return selection.signature === signature ? selection.stockId : "";
}
