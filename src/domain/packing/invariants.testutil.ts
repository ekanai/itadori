/**
 * テスト専用：PackingResult の物理的な不変条件を 0.1 mm 整数で検証する。
 * 失敗時は最初に見つかった違反を文字列で返す（null なら全条件を満たす）。
 */
import type { PackingResult, PartSpec } from "../types";
import { toTenthMm as t } from "../units";

type R = [x: number, y: number, w: number, h: number];
const key = (r: R) => r.join(",");

export function checkInvariants(
  r: PackingResult,
  parts: PartSpec[],
  kerfMm: number,
): string | null {
  const L = t(r.stock.lengthMm),
    W = t(r.stock.widthMm),
    k = t(kerfMm);
  if (L < W) return "母材が長辺=X軸に正規化されていない";

  // 1. 全インスタンスが「配置」か「未配置」のどちらか一方に1回だけ現れる
  const seen = new Map<string, number>();
  for (const s of r.sheets)
    for (const p of s.placements) {
      const id = p.partId + "#" + p.instanceIndex;
      seen.set(id, (seen.get(id) ?? 0) + 1);
    }
  const total = parts.reduce((n, p) => n + p.quantity, 0);
  const placedCount = [...seen.values()].reduce((a, b) => a + b, 0);
  if ([...seen.values()].some((v) => v > 1)) return "同一インスタンスの重複配置";
  if (placedCount + r.unplacedParts.length !== total)
    return `配置${placedCount}+未配置${r.unplacedParts.length}≠総数${total}`;

  let cutTotal = 0;
  let usedTotal = 0;
  for (const s of r.sheets) {
    cutTotal += s.cuts.length;
    if (s.placements.length === 0) return "空のシート";
    const rects: R[] = s.placements.map((p) => [
      t(p.xMm),
      t(p.yMm),
      t(p.placedLengthMm),
      t(p.placedWidthMm),
    ]);
    let used = 0;
    for (const [i, p] of s.placements.entries()) {
      const [x, y, w, h] = rects[i];
      used += w * h;
      // 2. 母材枠内
      if (x < 0 || y < 0 || x + w > L || y + h > W) return `枠外: ${p.name}`;
      // 3. 寸法・木目
      const spec = parts.find((q) => q.id === p.partId)!;
      const a = t(spec.lengthMm),
        b = t(spec.widthMm);
      const sameSet = (w === a && h === b) || (w === b && h === a);
      if (!sameSet) return `寸法不一致: ${p.name}`;
      if (spec.grain === "long-edge" && w < h) return `long-edge違反: ${p.name}`;
      if (spec.grain === "short-edge" && w > h) return `short-edge違反: ${p.name}`;
      if (p.rotated !== (w !== a)) return `rotatedフラグ不整合: ${p.name}`;
      // 4. 重なりなし＋隣接パーツ間に切り代
      for (const [x2, y2, w2, h2] of rects.slice(i + 1)) {
        const apart =
          x + w + k <= x2 || x2 + w2 + k <= x || y + h + k <= y2 || y2 + h2 + k <= y;
        if (!apart) return `重なり or 切り代不足: ${p.name}`;
      }
    }
    usedTotal += used;
    if (Math.abs(s.usedAreaMm2 - used / 100) > 1e-6) return "使用面積不一致";

    // 5. ギロチン再生：各カットは「その時点の1つの矩形を端から端まで」直線で2分割する
    let leaves: R[] = [[0, 0, L, W]];
    for (const c of s.cuts) {
      const vertical = c.orientation === "vertical";
      const [x1, y1, x2, y2] = [c.x1Mm, c.y1Mm, c.x2Mm, c.y2Mm].map(t);
      if (vertical ? x1 !== x2 : y1 !== y2) return "カット線が軸に平行でない";
      const i = leaves.findIndex(([x, y, w, h]) =>
        vertical
          ? y === Math.min(y1, y2) && y + h === Math.max(y1, y2) && x < x1 && x1 < x + w
          : x === Math.min(x1, x2) && x + w === Math.max(x1, x2) && y < y1 && y1 < y + h,
      );
      if (i < 0) return `ギロチン不成立のカット: ${JSON.stringify(c)}`;
      const [[x, y, w, h]] = leaves.splice(i, 1);
      const children: R[] = vertical
        ? [
            [x, y, x1 - x, h],
            [x1 + k, y, x + w - x1 - k, h],
          ]
        : [
            [x, y, w, y1 - y],
            [x, y1 + k, w, y + h - y1 - k],
          ];
      leaves = [...leaves, ...children.filter((q) => q[2] > 0 && q[3] > 0)];
    }
    const finished = [
      ...rects,
      ...s.offcuts.map((o): R => [t(o.xMm), t(o.yMm), t(o.lengthMm), t(o.widthMm)]),
    ];
    const a = leaves.map(key).sort(),
      b = finished.map(key).sort();
    if (a.join("|") !== b.join("|"))
      return "カット後の矩形がパーツ＋端材と一致しない";
    if (s.utilizationRate < 0 || s.utilizationRate > 1) return "歩留まりが0〜1外";
  }
  if (cutTotal !== r.totalCutCount) return "総カット回数不一致";
  if (r.totalSheets !== r.sheets.length) return "総枚数不一致";
  if (Math.abs(r.totalUsedAreaMm2 - usedTotal / 100) > 1e-6) return "総使用面積不一致";
  if (Math.abs(r.totalStockAreaMm2 - (L * W * r.totalSheets) / 100) > 1e-6)
    return "総板面積不一致";
  if (Math.abs(r.totalWasteAreaMm2 - (r.totalStockAreaMm2 - r.totalUsedAreaMm2)) > 1e-6)
    return "廃材面積不一致";
  return null;
}

/** 決定論的な擬似乱数（mulberry32） */
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
