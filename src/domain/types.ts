export type InputMode = "furniture" | "custom";

export type FurnitureTemplateId = "open-shelf" | "simple-box" | "u-rack";

/**
 * 組み方:
 * - 'top-over': 天板（および底板）被せ【デフォルト・家具ベストプラクティス】
 * - 'side-through': 側板通し
 */
export type JoineryType = "top-over" | "side-through";

/**
 * パーツの木目制約（母材は常に長辺方向 = X軸が木目）:
 * - 'long-edge': パーツの長い辺を母材の木目方向（X軸）に固定【デフォルト】
 * - 'short-edge': パーツの短い辺を母材の木目方向（X軸）に固定
 * - 'free': 木目制約なし（90度回転して配置可）
 */
export type GrainDirection = "long-edge" | "short-edge" | "free";

export interface FurnitureInput {
  templateId: FurnitureTemplateId;
  widthMm: number; // 外寸 幅 W
  heightMm: number; // 外寸 高さ H
  depthMm: number; // 外寸 奥行き D
  thicknessMm: number; // 板厚 t（デフォルト 18）
  shelfCount: number; // open-shelf用：中間棚板の枚数（0〜8、デフォルト 2）
  hasBackPanel: boolean; // simple-box用：はめ込み背板の有無（デフォルト false）
  joinery: JoineryType; // デフォルト 'top-over'
}

export interface PartSpec {
  id: string;
  name: string; // 例: '天板', '底板', '側板', '棚板', '背板'
  lengthMm: number; // 基準となる辺1（UI上では「長さ」または「幅」）
  widthMm: number; // 基準となる辺2（UI上では「幅」または「奥行」）
  quantity: number; // 枚数（1以上の整数）
  grain: GrainDirection; // デフォルト 'long-edge'
}

export interface FurnitureInnerDimensions {
  innerWidthMm: number;
  innerHeightMm: number; // 全体内寸高さ（オープンシェルフは1段あたり内寸も算出）
  innerDepthMm: number;
  shelfClearanceMm?: number; // open-shelf時の1段あたり有効高さ
}

export interface FurnitureDerivationResult {
  parts: PartSpec[];
  innerDimensions: FurnitureInnerDimensions;
  errors: string[]; // バリデーションエラー（空なら正常）
}

export interface StockBoard {
  id: string;
  label: string; // 例: 'サブロク板 (910×1820)'
  lengthMm: number; // 長辺（木目方向 = X軸）。必ず lengthMm >= widthMm に正規化
  widthMm: number; // 短辺（木目直角方向 = Y軸）
  category: "standard" | "custom";
}

export type StockSelectionMode = "auto" | "manual";

export interface CuttingConfig {
  stockMode: StockSelectionMode; // デフォルト 'auto'
  selectedStockId: string; // manual時に使用（プリセットID or 'custom'）
  customStockLengthMm: number; // custom選択時
  customStockWidthMm: number; // custom選択時
  kerfMm: number; // 切り代（デフォルト 3）
}

export interface PlacedPart {
  partId: string;
  instanceIndex: number; // 同一パーツ内の連番（0-based）
  name: string;
  xMm: number; // 左上X（木目方向）
  yMm: number; // 左上Y（木目直角方向）
  placedLengthMm: number; // X軸方向の配置サイズ
  placedWidthMm: number; // Y軸方向の配置サイズ
  originalLengthMm: number;
  originalWidthMm: number;
  rotated: boolean;
  grain: GrainDirection;
}

export interface CutLine {
  orientation: "horizontal" | "vertical";
  x1Mm: number;
  y1Mm: number;
  x2Mm: number;
  y2Mm: number;
}

export interface OffcutRect {
  xMm: number;
  yMm: number;
  lengthMm: number;
  widthMm: number;
}

export interface PackedSheet {
  sheetIndex: number; // 0-based
  stock: StockBoard;
  placements: PlacedPart[];
  cuts: CutLine[];
  offcuts: OffcutRect[];
  usedAreaMm2: number;
  wasteAreaMm2: number;
  utilizationRate: number; // 0〜1
}

export interface UnplacedPart {
  partId: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  grain: GrainDirection;
  reason: string; // 例: '選択した板材サイズに収まりません（木目制約含む）'
}

export interface PackingResult {
  stock: StockBoard;
  kerfMm: number;
  sheets: PackedSheet[];
  unplacedParts: UnplacedPart[];
  totalSheets: number;
  totalStockAreaMm2: number;
  totalUsedAreaMm2: number;
  totalWasteAreaMm2: number;
  overallUtilizationRate: number; // 0〜1
  totalCutCount: number;
}

export interface AutoSelectResult {
  recommended: PackingResult | null; // 全パーツ配置可能な最適規格（なければ null）
  candidates: PackingResult[]; // 定番全規格の計算結果（スコア順）
}
