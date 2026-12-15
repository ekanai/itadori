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

export const FURNITURE_PRESETS: {
  id: string;
  label: string;
  furniture: FurnitureInput;
}[] = [
  {
    id: "monitor-stand",
    label: "モニター台",
    furniture: {
      ...DEFAULT_FURNITURE,
      templateId: "u-rack",
      widthMm: 600,
      heightMm: 100,
      depthMm: 220,
      shelfCount: 0,
    },
  },
  {
    id: "a4-bookshelf",
    label: "A4本棚 3段",
    furniture: {
      ...DEFAULT_FURNITURE,
      widthMm: 600,
      heightMm: 1050,
      depthMm: 280,
      shelfCount: 2,
    },
  },
  {
    id: "entryway-rack",
    label: "玄関ラック 2段",
    furniture: {
      ...DEFAULT_FURNITURE,
      widthMm: 700,
      heightMm: 450,
      depthMm: 280,
      shelfCount: 1,
    },
  },
];

/**
 * 現在の家具入力と全項目が一致するプリセットのID（なければ null）。
 * 読込後に寸法などを1つでも変えると、選択表示は外れる。
 */
export function matchingPresetId(f: FurnitureInput): string | null {
  const keys = Object.keys(DEFAULT_FURNITURE) as (keyof FurnitureInput)[];
  const preset = FURNITURE_PRESETS.find((p) => keys.every((k) => p.furniture[k] === f[k]));
  return preset ? preset.id : null;
}

// 匿名3問フィードバック（Google フォーム、02_design.md 6.5③）。
// 空文字にすると結果下・フッターの導線を表示しない（安全分岐は App.tsx の FeedbackLink）。
export const FEEDBACK_FORM_URL: string =
  "https://docs.google.com/forms/d/e/1FAIpQLScpZjC9pv_IOYnu7hWTSa5vFRZNa_Jmmc_yvq4xqikgFwQfMA/viewform";
