# 02. ソースコード設計書（Software Design）

- **案件名**：itadori（DIY家具設計＆板取り最適化シミュレーター）
- **対応する企画書**：`docs/01_concept.md`
- **関連ADR**：`docs/adr/ADR-0001-architecture-and-woodworking-defaults.md`
- **最終更新日**：2026-12-07

> このドキュメントは **Codex（新規実装）の入力仕様** であり、**Claude Code（分析・テスト・改修）の検証基準** です。

---

## 1. アーキテクチャ概要・技術スタック

- **言語 / ビルド**：TypeScript 5.x / Vite 6.x
- **UI**：React 19.x / Tailwind CSS 4.x（または 3.x 安定版）
- **アイコン**：`lucide-react`（軽量・シンプル）
- **テスト**：Vitest（`src/domain/` の純粋ロジック単体テストを最重視）
- **永続化**：ブラウザ `localStorage`（サーバー・DBなし、完全クライアント完結）
- **ホスティング想定**：Cloudflare Pages / Vercel（静的ビルド `dist/`）

### 設計原則
1. **ドメイン層（`src/domain/`）は React・DOM に一切依存しない**純粋関数で構成する。
2. すべての寸法単位は **ミリメートル（`mm`）**。内部計算の誤差防止のため、パッキング処理では `0.1mm` 単位の整数（`toTenthMm` / `fromTenthMm`）を使用する。
3. 家具テンプレート・パーツ入力・設定の変更に対し、板取り計算は `useMemo` でリアルタイム（数ms以内）に再計算する。

---

## 2. ディレクトリ構成

```text
projects/itadori/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── AGENTS.md
├── CLAUDE.md
├── docs/
│   ├── 01_concept.md
│   ├── 02_design.md
│   ├── 03_status.md
│   └── adr/
│       └── ADR-0001-architecture-and-woodworking-defaults.md
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css                         # Tailwind + 印刷用 @media print スタイル
    ├── domain/                           # 【React非依存・純粋TypeScript】
    │   ├── types.ts                      # 全ドメイン型定義
    │   ├── constants.ts                  # ホームセンター定番規格・板厚・切り代プリセット
    │   ├── units.ts                      # 0.1mm整数変換・丸めヘルパー
    │   ├── furniture/
    │   │   ├── templates.ts              # 家具3種のパーツ自動算出・内寸計算・バリデーション
    │   │   └── templates.test.ts         # 家具展開ロジックの単体テスト
    │   └── packing/
    │       ├── guillotine.ts             # 2Dギロチンカット最適化エンジン（多戦略ベスト選択）
    │       ├── autoSelect.ts             # ホームセンター定番規格の自動最適選択
    │       └── packing.test.ts           # パッキング・不変条件・自動選択の単体テスト
    ├── state/
    │   └── useItadoriState.ts            # アプリ状態管理 + localStorage 永続化・復元
    └── components/
        ├── Header.tsx                    # タイトル・モード切替・印刷ボタン・リセット
        ├── FurnitureForm.tsx             # かんたん家具設計フォーム（3テンプレート・外寸・板厚・組み方）
        ├── FurniturePreviewSvg.tsx       # 家具の簡易2D正面プレビュー＋内寸表示
        ├── PartsEditor.tsx               # 自由パーツ一覧・編集テーブル（テンプレートからの引き継ぎ対応）
        ├── CuttingSettingsPanel.tsx      # 規格モード（自動選択/手動）・切り代・木目設定
        ├── StockComparisonBar.tsx        # 自動選択結果＆他規格候補の比較チップ
        ├── CuttingLayoutView.tsx         # 最適化サマリー（枚数・歩留まり・カット回数）＋板材ごとの図面一覧
        ├── SheetDiagramSvg.tsx           # 1枚の板材のSVGカット図（パーツ名・寸法・木目・カット線・余白）
        └── PrintCutSheet.tsx             # ホームセンター提示・印刷用カット依頼表（@media print最適化）
```

---

## 3. データモデル・型定義（`src/domain/types.ts`）

```ts
export type InputMode = 'furniture' | 'custom';

export type FurnitureTemplateId = 'open-shelf' | 'simple-box' | 'u-rack';

/**
 * 組み方:
 * - 'top-over': 天板（および底板）被せ【デフォルト・家具ベストプラクティス】
 * - 'side-through': 側板通し
 */
export type JoineryType = 'top-over' | 'side-through';

/**
 * パーツの木目制約（母材は常に長辺方向 = X軸が木目）:
 * - 'long-edge': パーツの長い辺を母材の木目方向（X軸）に固定【デフォルト】
 * - 'short-edge': パーツの短い辺を母材の木目方向（X軸）に固定
 * - 'free': 木目制約なし（90度回転して配置可）
 */
export type GrainDirection = 'long-edge' | 'short-edge' | 'free';

export interface FurnitureInput {
  templateId: FurnitureTemplateId;
  widthMm: number;        // 外寸 幅 W
  heightMm: number;       // 外寸 高さ H
  depthMm: number;        // 外寸 奥行き D
  thicknessMm: number;    // 板厚 t（デフォルト 18）
  shelfCount: number;     // open-shelf用：中間棚板の枚数（0〜8、デフォルト 2）
  hasBackPanel: boolean;  // simple-box用：はめ込み背板の有無（デフォルト false）
  joinery: JoineryType;   // デフォルト 'top-over'
}

export interface PartSpec {
  id: string;
  name: string;           // 例: '天板', '底板', '側板', '棚板', '背板'
  lengthMm: number;       // 基準となる辺1（UI上では「長さ」または「幅」）
  widthMm: number;        // 基準となる辺2（UI上では「幅」または「奥行」）
  quantity: number;       // 枚数（1以上の整数）
  grain: GrainDirection;  // デフォルト 'long-edge'
}

export interface FurnitureInnerDimensions {
  innerWidthMm: number;
  innerHeightMm: number;          // 全体内寸高さ（オープンシェルフは1段あたり内寸も算出）
  innerDepthMm: number;
  shelfClearanceMm?: number;      // open-shelf時の1段あたり有効高さ
}

export interface FurnitureDerivationResult {
  parts: PartSpec[];
  innerDimensions: FurnitureInnerDimensions;
  errors: string[];               // バリデーションエラー（空なら正常）
}

export interface StockBoard {
  id: string;
  label: string;          // 例: 'サブロク板 (910×1820)'
  lengthMm: number;       // 長辺（木目方向 = X軸）。必ず lengthMm >= widthMm に正規化
  widthMm: number;        // 短辺（木目直角方向 = Y軸）
  category: 'standard' | 'custom';
}

export type StockSelectionMode = 'auto' | 'manual';

export interface CuttingConfig {
  stockMode: StockSelectionMode;  // デフォルト 'auto'
  selectedStockId: string;        // manual時に使用（プリセットID or 'custom'）
  customStockLengthMm: number;    // custom選択時
  customStockWidthMm: number;     // custom選択時
  kerfMm: number;                 // 切り代（デフォルト 3）
}

export interface PlacedPart {
  partId: string;
  instanceIndex: number;  // 同一パーツ内の連番（0-based）
  name: string;
  xMm: number;            // 左上X（木目方向）
  yMm: number;            // 左上Y（木目直角方向）
  placedLengthMm: number; // X軸方向の配置サイズ
  placedWidthMm: number;  // Y軸方向の配置サイズ
  originalLengthMm: number;
  originalWidthMm: number;
  rotated: boolean;
  grain: GrainDirection;
}

export interface CutLine {
  orientation: 'horizontal' | 'vertical';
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
  sheetIndex: number;     // 0-based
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
  reason: string;         // 例: '選択した板材サイズに収まりません（木目制約含む）'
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
  recommended: PackingResult | null;  // 全パーツ配置可能な最適規格（なければ null）
  candidates: PackingResult[];        // 定番全規格の計算結果（スコア順）
}
```

---

## 4. 定数・プリセット仕様（`src/domain/constants.ts`）

### 板厚プリセット（ホームセンター供給が多い定番）
- `12mm`（合板・軽めの収納向け）
- `15mm`（合板標準）
- **`18mm`（デフォルト：パイン集成材・構造用合板の王道）**
- `24mm`（厚板・頑丈な棚や天板向け）
- ※自由入力（`4mm`〜`50mm`）も可

### 切り代（カーフ幅）プリセット
- `1.5mm`（手ノコ）
- `2mm`（丸ノコ）
- **`3mm`（デフォルト：ホームセンターのパネルソー標準）**
- `4mm`（余裕あり）
- ※自由入力（`0mm`〜`10mm`）も可

### ホームセンター定番板材規格（自動選択の対象・長辺が木目方向）
| ID | ラベル | 長辺 `lengthMm`（木目） | 短辺 `widthMm` |
| --- | --- | --- | --- |
| `hc-300x910` | `300 × 910 mm` | `910` | `300` |
| `hc-450x910` | `450 × 910 mm` | `910` | `450` |
| `hc-600x910` | `600 × 910 mm` | `910` | `600` |
| `hc-300x1820` | `300 × 1820 mm` | `1820` | `300` |
| `hc-450x1820` | `450 × 1820 mm` | `1820` | `450` |
| `hc-600x1820` | `600 × 1820 mm` | `1820` | `600` |
| `hc-910x1820` | `サブロク板 (910 × 1820 mm)` | `1820` | `910` |

---

## 5. ドメインロジック詳細仕様

### 5.1 家具テンプレート展開（`src/domain/furniture/templates.ts`）

外寸 `W = widthMm`, `H = heightMm`, `D = depthMm`, 板厚 `t = thicknessMm` とする。  
すべてのパーツのデフォルト木目は `grain: 'long-edge'`。

#### 共通バリデーション
- `t < 4 || t > 50` → エラー
- `D < 50 || D > 2000` → エラー
- `W <= 2 * t + 20` → エラー（「幅は板厚2枚分より十分大きくしてください」）
- `open-shelf`: `shelfCount < 0 || shelfCount > 8` または `H <= (shelfCount + 2) * t + 20` → エラー
- `simple-box`: `H <= 2 * t + 20` → エラー
- `u-rack`: `H <= t + 20` → エラー

#### ① オープンシェルフ（`open-shelf`）
- **`joinery === 'top-over'`（天板・底板被せ・デフォルト）**：
  - 天板 × 1：`W × D`
  - 底板 × 1：`W × D`
  - 側板 × 2：`(H - 2t) × D`
  - 中間棚板 × `shelfCount`（`shelfCount > 0`時）：`(W - 2t) × D`
- **`joinery === 'side-through'`（側板通し）**：
  - 側板 × 2：`H × D`
  - 天板 × 1：`(W - 2t) × D`
  - 底板 × 1：`(W - 2t) × D`
  - 中間棚板 × `shelfCount`（`shelfCount > 0`時）：`(W - 2t) × D`
- **内寸**：
  - `innerWidthMm = W - 2t`
  - `innerHeightMm = H - 2t`
  - `innerDepthMm = D`
  - `shelfClearanceMm = (H - (shelfCount + 2) * t) / (shelfCount + 1)`（小数第1位丸め）

#### ② シンプルボックス（`simple-box`）
- **`joinery === 'top-over'`（天板・底板被せ・デフォルト）**：
  - 天板 × 1：`W × D`
  - 底板 × 1：`W × D`
  - 側板 × 2：`(H - 2t) × D`
  - 背板（`hasBackPanel === true` 時、同板厚のはめ込み背板）× 1：`(W - 2t) × (H - 2t)`
- **`joinery === 'side-through'`（側板通し）**：
  - 側板 × 2：`H × D`
  - 天板 × 1：`(W - 2t) × D`
  - 底板 × 1：`(W - 2t) × D`
  - 背板（`hasBackPanel === true` 時）× 1：`(W - 2t) × (H - 2t)`
- **内寸**：
  - `innerWidthMm = W - 2t`
  - `innerHeightMm = H - 2t`
  - `innerDepthMm = hasBackPanel ? D - t : D`

#### ③ コの字ラック（`u-rack`）
- **`joinery === 'top-over'`（天板被せ・デフォルト）**：
  - 天板 × 1：`W × D`
  - 側板 × 2：`(H - t) × D`
- **`joinery === 'side-through'`（側板通し）**：
  - 側板 × 2：`H × D`
  - 天板 × 1：`(W - 2t) × D`
- **内寸**：
  - `innerWidthMm = W - 2t`
  - `innerHeightMm = H - t`
  - `innerDepthMm = D`

---

### 5.2 2Dギロチンカット最適化エンジン（`src/domain/packing/guillotine.ts`）

#### 座標系・正規化
- 母材は `L = Math.max(stock.lengthMm, stock.widthMm)` を X 軸（木目方向）、`W = Math.min(stock.lengthMm, stock.widthMm)` を Y 軸（木目直角方向）とする。
- 内部演算は `toTenthMm(mm) = Math.round(mm * 10)` で整数化し、返却時に `fromTenthMm` で `mm` に戻す。

#### 木目制約に基づく配置可能向き（Orientations）
パーツの2辺を `long = Math.max(lengthMm, widthMm)`、`short = Math.min(lengthMm, widthMm)` とするとき：
- `grain === 'long-edge'`：**`{ placedL: long, placedW: short, rotated: lengthMm < widthMm }` のみ許可**（長辺を必ずX軸＝木目方向に合わせる）
- `grain === 'short-edge'`：**`{ placedL: short, placedW: long, rotated: lengthMm > widthMm }` のみ許可**（短辺を必ずX軸＝木目方向に合わせる）
- `grain === 'free'`：
  - `{ placedL: lengthMm, placedW: widthMm, rotated: false }`
  - `lengthMm !== widthMm` の場合は `{ placedL: widthMm, placedW: lengthMm, rotated: true }` も許可

#### ギロチン分割ルール（パネルソー切断の保証）
自由矩形 `R = (rx, ry, rw, rh)` の左上 `(rx, ry)` にサイズ `(pw, ph)` のパーツを配置する場合（前提：`pw <= rw && ph <= rh`）：

- **余白判定**：
  - 右にカットが必要か：`needRightCut = pw < rw`
  - 下にカットが必要か：`needBottomCut = ph < rh`
- **分割方向（Horizontal vs Vertical）**：
  1. **Horizontal Split（まず水平線 `y = ry + ph` で端から端まで切断）**
     - `needBottomCut` なら水平カット線 `(rx, ry + ph) -> (rx + rw, ry + ph)` を記録
     - `needRightCut` なら上帯に対して垂直カット線 `(rx + pw, ry) -> (rx + pw, ry + ph)` を記録
     - 新たな自由矩形：
       - 右残り：幅 `rw - pw - kerf > 0` のとき `(rx + pw + kerf, ry, rw - pw - kerf, ph)`
       - 下残り：高さ `rh - ph - kerf > 0` のとき `(rx, ry + ph + kerf, rw, rh - ph - kerf)`
  2. **Vertical Split（まず垂直線 `x = rx + pw` で端から端まで切断）**
     - `needRightCut` なら垂直カット線 `(rx + pw, ry) -> (rx + pw, ry + rh)` を記録
     - `needBottomCut` なら左列に対して水平カット線 `(rx, ry + ph) -> (rx + pw, ry + ph)` を記録
     - 新たな自由矩形：
       - 下残り：高さ `rh - ph - kerf > 0` のとき `(rx, ry + ph + kerf, pw, rh - ph - kerf)`
       - 右残り：幅 `rw - pw - kerf > 0` のとき `(rx + pw + kerf, ry, rw - pw - kerf, rh)`
- **※切り代（kerf）の扱い**：
  - パーツが自由矩形の右端・下端にピッタリ一致する場合（`pw === rw` または `ph === rh`）はカット線不要・切り代消費なし。
  - 余り幅が `0 < (rw - pw) <= kerf` の場合、カット線は引くが再利用可能な自由矩形は生成しない（切り落とし端材）。

#### 多戦略ベスト探索（決定論的）
以下のソート順（4種）× 分割戦略（4種）＝計16通りの結果を計算し、最良レイアウトを返す：
- **パーツ並び順**：
  1. 面積降順 (`area desc`)
  2. 長辺降順 (`max(l, w) desc`)
  3. 縦（Y側想定）降順
  4. 横（X側想定）降順
- **分割ルール**：
  1. `SLAS`（Shorter Leftover Axis Split：残余幅が短い軸に沿って分割し、大きい余白を1枚で残す）
  2. `LLAS`（Longer Leftover Axis Split）
  3. `horizontal`（常に水平優先）
  4. `vertical`（常に垂直優先）
- **配置先選択**：既存の全シートの自由矩形から **BSSF（Best Short Side Fit：余白の短辺が最小）** で探索。どこにも入らなければ新しいシートを追加。1枚の新品シートにも入らないパーツは `unplacedParts` に記録する。
- **最良レイアウトの評価基準（優先順）**：
  1. `unplacedParts.length` が最小
  2. `totalSheets` が最小
  3. `totalWasteAreaMm2` が最小
  4. `totalCutCount` が最小

---

### 5.3 ホームセンター定番規格の自動選択（`src/domain/packing/autoSelect.ts`）

- `STANDARD_STOCK_BOARDS` の全7規格に対し `packGuillotine(parts, stock, kerfMm)` を実行する。
- 候補の並び順（スコア優先度）：
  1. 全パーツ配置可能（`unplacedParts.length === 0`）を優先
  2. **総板面積（`totalStockAreaMm2`）が最小**（無駄な大判購入を避け、材料費・廃材を最小化）
  3. 同面積なら **枚数（`totalSheets`）が少ない方**
  4. さらに同点なら **カット回数（`totalCutCount`）が少ない方**
- `recommended` には最上位の配置可能候補を返す（全規格で収まらないパーツがある場合は `null` とし、UIで警告＋カスタム規格入力を促す）。

---

## 6. UI / 画面設計

### 全体レイアウト（レスポンシブ 2カラム）
- **ヘッダー**：`itadori` ロゴ、入力モード切替タブ（`かんたん家具設計` / `自由パーツ入力`）、`カット依頼表を印刷` ボタン、`初期化` ボタン
- **左ペイン（入力・設定エリア）**：
  - **家具設計モード時**：
    - テンプレート選択カード（オープンシェルフ / シンプルボックス / コの字ラック）
    - 外寸入力（幅 W / 高さ H / 奥行 D mm）、板厚プリセット＋カスタム、棚枚数／背板トグル、組み方（天板被せ / 側板通し）
    - **2D正面プレビューSVG ＋ 内寸バッジ**（例：「内寸: 幅 764 × 1段高さ 270 × 奥行 300 mm」）
    - 生成されたパーツ一覧の確認テーブル＋「このパーツを自由編集へコピー」ボタン
  - **自由パーツ入力モード時**：
    - パーツの追加・編集・削除テーブル（パーツ名、長さmm、幅mm、枚数、木目方向）
  - **板材・カット設定パネル**：
    - 板材選択：`自動おすすめ（ホームセンター定番）` / `手動指定`
    - 切り代（カーフ幅）プリセット（デフォルト `3mm`）
- **右ペイン（板取り結果・図面エリア）**：
  - **サマリーカード**：推奨板材規格・必要枚数・総使用率（歩留まり％）・総カット回数
  - **定番規格の比較バー（自動選択時）**：おすすめ規格の横に他規格（例：`450×1820 × 2枚`、`910×1820 × 1枚`）を一覧表示し、クリックで一時プレビュー切替可能
  - **未配置エラーバナー**：板サイズ超過パーツがあれば赤枠で理由を表示
  - **板材ごとのカット配置図（`SheetDiagramSvg`）**：
    - 板材の外枠・寸法ラベル・**木目方向矢印（→ 木目方向）**
    - 各パーツの矩形（色分け・パーツ名・配置寸法 `W×H` 表示・ホバーで詳細）
    - カット線（破線または実線）と主要端材の寸法表示
- **印刷専用ビュー（`PrintCutSheet` / `@media print`）**：
  - 入力フォームやヘッダーボタンを隠し、**①作成概要（板材規格・枚数・板厚・切り代）②パーツ明細表 ③各板材の白黒印刷でも見やすい高コントラストカット図**をA4縦/横に収まるレイアウトで出力する。

---

## 7. セキュリティ・環境変数方針
- 外部API通信・認証・機密環境変数は一切不要。
- `localStorage` の読み込み時は JSON パースエラーやスキーマ不整合を安全にキャッチし、デフォルト状態へフォールバックする。

---

## 8. 完了条件（Acceptance Criteria）
- [ ] `npm run build` および `npx tsc --noEmit` がエラーなく通る
- [ ] `npm test`（Vitest）がすべてパスし、以下が検証されている：
  - 3種の家具テンプレート（天板被せ／側板通し・背板有無）のパーツ寸法と内寸が正確である
  - 配置された全パーツが重ならず、母材サイズ内に収まっている
  - 隣接パーツ間に切り代（`kerfMm`）が確保されている
  - `long-edge` / `short-edge` の木目方向制約が100%守られている
  - ホームセンター定番規格の自動選択が総面積最小・全配置可能を正しく選ぶ
  - 収まらないパーツが `unplacedParts` に正しく報告される
- [ ] ブラウザ上で家具の外寸変更に応じてリアルタイムにパーツ一覧・内寸・最適規格・SVGカット図が更新される
- [ ] 印刷プレビュー（`@media print`）でホームセンター提示用のカット依頼表が崩れず出力される
- [ ] リロード時に `localStorage` から入力状態が復元される

---

## 9. 実装タスク分割（Codex 向けステップ）

Codex は以下の順序で実装を進めること。

### Step 1: プロジェクト初期化
- `projects/itadori/` に Vite + React + TypeScript + Tailwind CSS + Vitest + `lucide-react` の環境を構築する。
- `package.json` の scripts（`dev`, `build`, `preview`, `test`）を整備し、`.gitignore` を作成する。
- 確認方法：`npm run build` と `npm test -- --run` が通ること。

### Step 2: ドメイン型・定数・家具パーツ展開ロジック
- `src/domain/types.ts`, `src/domain/constants.ts`, `src/domain/units.ts` を実装する。
- `src/domain/furniture/templates.ts`（3テンプレートのパーツ算出・内寸・バリデーション）と `templates.test.ts` を実装する。
- 確認方法：`npm test -- --run` で全テストが通ること。

### Step 3: 2Dギロチンカット最適化＆自動規格選択エンジン
- `src/domain/packing/guillotine.ts`（多戦略ギロチンパッキング＋カット線・端材出力）を実装する。
- `src/domain/packing/autoSelect.ts`（定番7規格からの最適自動選択）を実装する。
- `src/domain/packing/packing.test.ts`（不変条件チェック・切り代・木目・自動選択・エラーケース）を実装する。
- 確認方法：`npm test -- --run` で全テストが通ること。

### Step 4: UI実装（家具設計・自由パーツ入力・SVGカット図・状態永続化）
- `src/state/useItadoriState.ts`（状態管理＋`localStorage` 永続化）を実装する。
- `src/components/` 配下の各コンポーネント（`Header`, `FurnitureForm`, `FurniturePreviewSvg`, `PartsEditor`, `CuttingSettingsPanel`, `StockComparisonBar`, `CuttingLayoutView`, `SheetDiagramSvg`）および `App.tsx` を実装する。
- 確認方法：`npm run dev` で全モードの操作・リアルタイム再計算・リロード復元を確認、`npx tsc --noEmit` と `npm run build` が通ること。

### Step 5: 印刷用カット依頼シート＆仕上げ
- `src/components/PrintCutSheet.tsx` と `src/index.css` の `@media print` スタイルを実装し、白黒印刷・PDF保存でも見やすいレイアウトに仕上げる。
- 全体の型チェック・ビルド・テストを実行し、`docs/03_status.md` に完了報告と設計からの逸脱・補足事項を記録する。
