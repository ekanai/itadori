import type {
  FurnitureInput,
  FurnitureDerivationResult,
  PartSpec,
} from "../types";
import { roundMm, toTenthMm as tm } from "../units";
export function deriveFurniture(
  input: FurnitureInput,
): FurnitureDerivationResult {
  const {
    widthMm: w,
    heightMm: h,
    depthMm: d,
    thicknessMm: t,
    shelfCount: n,
    templateId,
    joinery,
  } = input;
  const open = templateId === "open-shelf",
    rack = templateId === "u-rack";
  const back = templateId === "simple-box" && input.hasBackPanel;
  const errors: string[] = [];
  if (![w, h, d, t].every(Number.isFinite))
    errors.push("寸法を入力してください");
  // 境界判定は 0.1 mm 整数で行い、浮動小数点誤差で境界の可否が揺れないようにする。
  const [W, H, D, T] = [w, h, d, t].map(tm);
  if (T < 40 || T > 500) errors.push("板厚は4〜50 mmです");
  if (D < 500 || D > 20000) errors.push("奥行は50〜2000 mmです");
  if (W <= 2 * T + 200)
    errors.push("幅は板厚2枚分より十分大きくしてください");
  const shelfOk = !open || (Number.isInteger(n) && n >= 0 && n <= 8);
  if (!shelfOk) errors.push("中間棚板は0〜8枚です");
  if (shelfOk && H <= (open ? n + 2 : rack ? 1 : 2) * T + 200)
    errors.push("高さを大きくしてください");
  const iw = roundMm(w - 2 * t),
    ih = roundMm(h - (rack ? 1 : 2) * t);
  const innerDimensions = {
    innerWidthMm: iw,
    innerHeightMm: ih,
    innerDepthMm: roundMm(d - (back ? t : 0)),
    ...(open ? { shelfClearanceMm: roundMm((ih - n * t) / (n + 1)) } : {}),
  };
  const parts: PartSpec[] = [];
  function add(
    id: string,
    name: string,
    lengthMm: number,
    widthMm: number,
    quantity = 1,
  ) {
    parts.push({
      id,
      name,
      lengthMm: roundMm(lengthMm),
      widthMm: roundMm(widthMm),
      quantity,
      grain: "long-edge",
    });
  }
  if (!errors.length) {
    const cap = joinery === "top-over";
    add("top", "天板", cap ? w : iw, d);
    if (!rack) add("bottom", "底板", cap ? w : iw, d);
    add("side", "側板", cap ? ih : h, d, 2);
    if (open && n) add("shelf", "中間棚板", iw, d, n);
    if (back) add("back", "背板", iw, ih);
  }
  return { parts, innerDimensions, errors };
}
