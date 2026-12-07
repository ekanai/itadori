/** DIY向けの免責注記（画面フッター・印刷用カット依頼表で共通）。docs/02_design.md セクション6 */
export const DISCLAIMER_TEXT =
  "計算結果は参考値です。実際の木材の反り・寸法公差・ノコ刃の厚みや強度を確認のうえ安全に作業してください。";

export function Disclaimer() {
  return <p className="disclaimer">{DISCLAIMER_TEXT}</p>;
}
