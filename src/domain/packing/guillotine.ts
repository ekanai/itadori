import type {
  PartSpec,
  StockBoard,
  PackingResult,
  PackedSheet,
  UnplacedPart,
} from "../types";
import { toTenthMm as ticks, fromTenthMm as mm } from "../units";
type Rect = { x: number; y: number; w: number; h: number };
type Sheet = { data: PackedSheet; free: Rect[]; usedTicks: number };
function orientations(p: PartSpec): number[][] {
  const a = ticks(p.lengthMm),
    b = ticks(p.widthMm);
  if (p.grain === "free")
    return a === b
      ? [[a, b]]
      : [
          [a, b],
          [b, a],
        ];
  const sides = [Math.max(a, b), Math.min(a, b)];
  return [p.grain === "long-edge" ? sides : sides.reverse()];
}
function split(
  sheet: Sheet,
  index: number,
  w: number,
  h: number,
  k: number,
  horizontal: boolean,
) {
  const [r] = sheet.free.splice(index, 1);
  const { x, y } = r;
  function right() {
    if (w === r.w) return;
    const height = horizontal ? h : r.h;
    sheet.data.cuts.push({
      orientation: "vertical",
      x1Mm: mm(x + w),
      x2Mm: mm(x + w),
      y1Mm: mm(y),
      y2Mm: mm(y + height),
    });
    if (r.w > w + k)
      sheet.free.push({ x: x + w + k, y, w: r.w - w - k, h: height });
  }
  function bottom() {
    if (h === r.h) return;
    const width = horizontal ? r.w : w;
    sheet.data.cuts.push({
      orientation: "horizontal",
      x1Mm: mm(x),
      x2Mm: mm(x + width),
      y1Mm: mm(y + h),
      y2Mm: mm(y + h),
    });
    if (r.h > h + k)
      sheet.free.push({ x, y: y + h + k, w: width, h: r.h - h - k });
  }
  if (horizontal) {
    bottom();
    right();
  } else {
    right();
    bottom();
  }
}
export function packGuillotine(
  parts: PartSpec[],
  board: StockBoard,
  kerfMm: number,
): PackingResult {
  const W = ticks(Math.max(board.lengthMm, board.widthMm)),
    H = ticks(Math.min(board.lengthMm, board.widthMm)),
    k = ticks(kerfMm);
  const stock = { ...board, lengthMm: mm(W), widthMm: mm(H) };
  // 面積は 0.1mm² 単位の整数で集計し、戦略間比較で浮動小数点の加算順誤差が出ないようにする。
  const areaTicks = W * H;
  const toMm2 = (ticks2: number) => ticks2 / 100;
  const items = parts.flatMap((p) =>
    Array.from({ length: p.quantity }, (_, instanceIndex) => ({
      p,
      instanceIndex,
      options: orientations(p),
    })),
  );
  function run(order: number, strategy: number): PackingResult {
    const sheets: Sheet[] = [],
      unplacedParts: UnplacedPart[] = [];
    const key = (v: (typeof items)[number]) => {
      const [w, h] = v.options[0];
      return [w * h, Math.max(w, h), h, w][order];
    };
    for (const { p, instanceIndex, options } of [...items].sort(
      (a, b) => key(b) - key(a),
    )) {
      const fit = options.find(([w, h]) => w <= W && h <= H);
      if (!fit) {
        unplacedParts.push({
          partId: p.id,
          name: p.name,
          lengthMm: p.lengthMm,
          widthMm: p.widthMm,
          grain: p.grain,
          reason: "選択した板材サイズに収まりません（木目制約含む）",
        });
        continue;
      }
      let target: Sheet | undefined,
        index = 0,
        score = Infinity,
        longScore = Infinity,
        [w, h] = fit;
      for (const sheet of sheets)
        for (const [i, r] of sheet.free.entries())
          for (const [a, b] of options) {
            const dx = r.w - a,
              dy = r.h - b,
              short = Math.min(dx, dy),
              long = Math.max(dx, dy);
            if (
              short >= 0 &&
              (short < score || (short === score && long < longScore))
            ) {
              target = sheet;
              index = i;
              score = short;
              longScore = long;
              w = a;
              h = b;
            }
          }
      if (!target) {
        target = {
          free: [{ x: 0, y: 0, w: W, h: H }],
          usedTicks: 0,
          data: {
            sheetIndex: sheets.length,
            stock,
            placements: [],
            cuts: [],
            offcuts: [],
            usedAreaMm2: 0,
            wasteAreaMm2: 0,
            utilizationRate: 0,
          },
        };
        sheets.push(target);
      }
      const r = target.free[index];
      target.data.placements.push({
        partId: p.id,
        instanceIndex,
        name: p.name,
        xMm: mm(r.x),
        yMm: mm(r.y),
        placedLengthMm: mm(w),
        placedWidthMm: mm(h),
        originalLengthMm: p.lengthMm,
        originalWidthMm: p.widthMm,
        grain: p.grain,
        rotated: w !== ticks(p.lengthMm),
      });
      target.usedTicks += w * h;
      const shorter = r.w - w <= r.h - h;
      split(target, index, w, h, k, [shorter, !shorter, true, false][strategy]);
    }
    let used = 0,
      cuts = 0;
    for (const { data, free, usedTicks } of sheets) {
      data.offcuts = free.map((r) => ({
        xMm: mm(r.x),
        yMm: mm(r.y),
        lengthMm: mm(r.w),
        widthMm: mm(r.h),
      }));
      data.usedAreaMm2 = toMm2(usedTicks);
      data.wasteAreaMm2 = toMm2(areaTicks - usedTicks);
      data.utilizationRate = usedTicks / areaTicks;
      used += usedTicks;
      cuts += data.cuts.length;
    }
    const total = areaTicks * sheets.length;
    return {
      stock,
      kerfMm: mm(k),
      sheets: sheets.map((s) => s.data),
      unplacedParts,
      totalSheets: sheets.length,
      totalStockAreaMm2: toMm2(total),
      totalUsedAreaMm2: toMm2(used),
      totalWasteAreaMm2: toMm2(total - used),
      overallUtilizationRate: total ? used / total : 0,
      totalCutCount: cuts,
    };
  }
  const compare = (a: PackingResult, b: PackingResult) =>
    a.unplacedParts.length - b.unplacedParts.length ||
    a.totalSheets - b.totalSheets ||
    a.totalWasteAreaMm2 - b.totalWasteAreaMm2 ||
    a.totalCutCount - b.totalCutCount;
  let best = run(0, 0);
  for (let i = 1; i < 16; i++) {
    const candidate = run(Math.floor(i / 4), i % 4);
    if (compare(candidate, best) < 0) best = candidate;
  }
  return best;
}
