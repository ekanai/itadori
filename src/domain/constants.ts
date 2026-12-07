import type { StockBoard, FurnitureInput } from "./types";
export const THICKNESSES = [12, 15, 18, 24];
export const KERFS = [1.5, 2, 3, 4];
export const STANDARD_STOCK_BOARDS: StockBoard[] = [
  [300, 910],
  [450, 910],
  [600, 910],
  [300, 1820],
  [450, 1820],
  [600, 1820],
  [910, 1820],
].map(([widthMm, lengthMm]) => ({
  id: "hc-" + widthMm + "x" + lengthMm,
  label:
    (widthMm === 910 ? "サブロク板 " : "") + widthMm + " × " + lengthMm + " mm",
  lengthMm,
  widthMm,
  category: "standard",
}));
export const DEFAULT_FURNITURE: FurnitureInput = {
  templateId: "open-shelf",
  widthMm: 800,
  heightMm: 900,
  depthMm: 300,
  thicknessMm: 18,
  shelfCount: 2,
  hasBackPanel: false,
  joinery: "top-over",
};
