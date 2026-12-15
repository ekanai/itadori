# 02. ソースコード設計書（Software Design）

- **案件名**：itadori（DIY家具設計＆板取り最適化シミュレーター）
- **対応する企画書**：`docs/01_concept.md`
- **関連ADR**：`docs/adr/ADR-0001-architecture-and-woodworking-defaults.md`
- **最終更新日**：2026-12-14（v1.1 仕様追記：定番プリセット・設計シェアURL・OGP・3問フィードバック導線・Vitest v5）

> このドキュメントは **Codex（新規実装）の入力仕様** であり、**Claude Code（分析・テスト・改修）の検証基準** です。

---

## 1. アーキテクチャ概要・技術スタック

- **言語 / ビルド**：TypeScript 5.x / Vite 6.x（6.4.6 以上）
- **UI**：React 19.x / 素の CSS（`src/index.css`、Tailwind 未使用で依存最小化）
- **アイコン**：`lucide-react`
- **テスト**：Vitest 5.x（`^5.1.2` 以上、`vite@6.4.6` / Node 22+ 互換。全依存ゼロ脆弱性を維持）
- **永続化**：ブラウザ `localStorage`（キー：`itadori.v1`、サーバー・DBなし、完全クライアント完結）
- **ホスティング想定**：Cloudflare Pages または Vercel（静的ビルド `dist/`、無料枠）

### 設計原則
1. **ドメイン層（`src/domain/`）および永続化パーサ（`src/state/persistence.ts`）は React・DOM に一切依存しない**純粋関数で構成する。
2. すべての寸法単位は **ミリメートル（`mm`）**。浮動小数点誤差を防ぐため、パッキングおよび家具境界判定では `0.1mm` 単位の整数（`toTenthMm` / `fromTenthMm`）を、面積集計・戦略比較では **`0.1mm²` 単位の整数** を使用する。
3. 家具テンプレート・パーツ入力・設定の変更に対し、板取り計算は `useMemo` でリアルタイム（数ms以内）に再計算する。
4. 同期計算のフリーズ防止のため、1設計あたりの総パーツ枚数上限を `MAX_TOTAL_PARTS = 500` とし、超過時は入力を保持したまま計算を停止してエラー表示する。

---

## 2. ディレクトリ構成

```text
projects/itadori/
├── index.html                            # meta description / OGP / SVG favicon 設定
├── public/
│   ├── favicon.svg                       # シンプルなSVGファビコン
│   ├── ogp.png                           # 静的OGPカード画像（1200×630）
│   └── _headers                          # Cloudflare Pages用セキュリティヘッダー（CSP等）
├── package.json
├── tsconfig.json
├── vite.config.ts
├── AGENTS.md
├── CLAUDE.md
├── docs/
│   ├── 01_concept.md
│   ├── 02_design.md
│   ├── 03_status.md
│   ├── 04_release_checklist.md           # リリース前チェックリスト
│   └── adr/
│       └── ADR-0001-architecture-and-woodworking-defaults.md
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css                         # 画面用CSS（冒頭にPreflight相当リセット） + 印刷用 @media print スタイル
    ├── security.test.ts                  # 【v1.1】外部リンクrel・XSS/iframe不在・CSP・OGP静的検証
    ├── domain/                           # 【React非依存・純粋TypeScript】
    │   ├── types.ts                      # 全ドメイン型定義
    │   ├── constants.ts                  # ホームセンター定番規格・板厚・切り代・定番プリセット・フォームURL
    │   ├── constants.test.ts             # 【v1.1】定番プリセット3種＆フォームURL検証
    │   ├── units.ts                      # 0.1mm整数変換・丸めヘルパー
    │   ├── validation.ts                 # 計画全体バリデーション（MAX_TOTAL_PARTS・0.1mm単位・重複排除）
    │   ├── validation.test.ts            # バリデーション単体テスト
    │   ├── furniture/
    │   │   ├── templates.ts              # 家具3種のパーツ自動算出・内寸計算・境界判定
    │   │   ├── templates.test.ts         # 家具展開の基本テスト
    │   │   └── templates.boundary.test.ts# 境界値・再組み立て外寸一致テスト
    │   └── packing/
    │       ├── guillotine.ts             # 2Dギロチンカット最適化エンジン（多戦略ベスト選択）
    │       ├── autoSelect.ts             # ホームセンター定番規格の自動最適選択（compareCandidates公開）
    │       ├── invariants.testutil.ts    # 0.1mm整数ベースの不変条件・ギロチン順次再生チェッカー
    │       ├── packing.test.ts           # パッキング基本テスト
    │       ├── guillotine.boundary.test.ts # 境界値・乱数150件不変条件テスト
    │       └── autoSelect.test.ts        # 自動選択・タイブレーク・性能テスト
    ├── state/
    │   ├── persistence.ts                # localStorage保存/復元（itadori.v1・項目単位フォールバック・newPartId）
    │   ├── persistence.test.ts           # 永続化・破損データ耐性テスト
    │   ├── previewSelection.ts           # 比較バーの一時プレビュー状態・設計シグネチャ判定
    │   ├── previewSelection.test.ts      # プレビュー自動リセット単体テスト
    │   ├── session.ts                    # 【v1.1】共有閲覧判定・保存可否・#s=消去の純粋関数
    │   ├── session.test.ts               # 【v1.1】共有セッション・localStorage非上書き単体テスト
    │   ├── shareUrl.ts                   # 【v1.1】設計シェアURL（#s=...）エンコード/デコード（React非依存）
    │   ├── shareUrl.test.ts              # 【v1.1】シェアURL往復・基本境界テスト
    │   ├── shareUrl.security.test.ts     # 【v1.1】4KB/50行/40字・不正UTF-8/JSON・XSS・プロトタイプ汚染テスト
    │   └── useItadoriState.ts            # React状態管理フック（session.ts経由で共有URL一時閲覧・非上書き対応）
    └── components/
        ├── Disclaimer.tsx                # DIY向け免責注記（フッター・印刷シート共用）
        ├── Fields.tsx                    # 数値入力（0表示・空欄NaNエラー扱い）等の共通フィールド
        ├── Header.tsx                    # タイトル・モード切替・印刷ボタン・リセット
        ├── FurnitureForm.tsx             # かんたん家具設計フォーム（3テンプレート・外寸・板厚・組み方・初心者説明）
        ├── FurniturePreviewSvg.tsx       # 家具の簡易2D正面プレビュー＋内寸表示
        ├── PartsEditor.tsx               # 自由パーツ一覧・編集テーブル（共通板厚欄つき）
        ├── CuttingSettingsPanel.tsx      # 規格モード（自動選択/手動）・切り代・木目設定
        ├── StockComparisonBar.tsx        # 自動選択結果＆他規格候補の折りたたみ比較バー
        ├── CuttingLayoutView.tsx         # 最適化サマリー（枚数・歩留まり・カット回数）＋板材ごとの図面一覧
        ├── SheetDiagramSvg.tsx           # 1枚の板材のSVGカット図（パーツ名・寸法・木目・カット線・余白）
        └── PrintCutSheet.tsx             # ホームセンター提示・印刷用カット依頼表（免責注記つき）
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
  thicknessMm: number;    // 板厚 t（デフォルト 18、自由入力モードでも依頼表印字用に共通利用）
  shelfCount: number;     // open-shelf用：中間棚板の枚数（0〜8、デフォルト 2）
  hasBackPanel: boolean;  // simple-box用：はめ込み背板の有無（デフォルト false）
  joinery: JoineryType;   // デフォルト 'top-over'
}

export interface PartSpec {
  id: string;
  name: string;           // 例: '天板', '底板', '側板', '棚板', '背板'
  lengthMm: number;       // 基準となる辺1
  widthMm: number;        // 基準となる辺2
  quantity: number;       // 枚数（1以上の整数）
  grain: GrainDirection;  // デフォルト 'long-edge'
}

export interface FurnitureInnerDimensions {
  innerWidthMm: number;
  innerHeightMm: number;
  innerDepthMm: number;
  shelfClearanceMm?: number; // open-shelf時の1段あたり有効高さ
}

export interface FurnitureDerivationResult {
  parts: PartSpec[];
  innerDimensions: FurnitureInnerDimensions;
  errors: string[];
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
  instanceIndex: number;
  name: string;
  xMm: number;
  yMm: number;
  placedLengthMm: number;
  placedWidthMm: number;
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
  sheetIndex: number;
  stock: StockBoard;
  placements: PlacedPart[];
  cuts: CutLine[];
  offcuts: OffcutRect[];
  usedAreaMm2: number;
  wasteAreaMm2: number;
  utilizationRate: number;
}

export interface UnplacedPart {
  partId: string;
  name: string;
  lengthMm: number;
  widthMm: number;
  grain: GrainDirection;
  reason: string;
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
  overallUtilizationRate: number;
  totalCutCount: number;
}

export interface AutoSelectResult {
  recommended: PackingResult | null;
  candidates: PackingResult[];
}
```

---

## 4. 定数・プリセット仕様（`src/domain/constants.ts`）

### 板厚プリセット（ホームセンター供給が多い定番）
- `12mm` / `15mm` / **`18mm`（デフォルト）** / `24mm` ＋自由入力（`4mm`〜`50mm`、0.1mm刻み）

### 切り代（カーフ幅）プリセット
- `1.5mm`（手ノコ） / `2mm`（丸ノコ） / **`3mm`（デフォルト：パネルソー標準）** / `4mm`（余裕あり）＋自由入力（`0mm`〜`10mm`、0.1mm刻み）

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

### 5.1 入力バリデーション（`src/domain/validation.ts`）
- `collectPlanErrors` で計画全体の入力検証を一元化し、エラーメッセージの重複を防ぐ。
- 寸法・切り代・板厚・カスタム規格は **0.1mm 単位の有限値**、寸法は正の数、パーツ枚数は1以上の整数とする。
- 空欄入力は黙って `0` 扱いせず `NaN` としてエラー表示し、計算・印刷を停止する（`0` を明示入力した場合のみ `0` として扱う）。
- 総パーツ枚数が `MAX_TOTAL_PARTS`（`500`）を超過した場合は入力を保持したまま計算を停止する。
- 自由パーツ入力モードでも依頼表に板厚を明記できるよう、家具モードと共通の板厚（4〜50mm）を検証・保持する。

### 5.2 家具テンプレート展開（`src/domain/furniture/templates.ts`）
外寸 `W = widthMm`, `H = heightMm`, `D = depthMm`, 板厚 `t = thicknessMm` とし、境界判定は 0.1mm 整数で行う。すべてのパーツのデフォルト木目は `grain: 'long-edge'`。

- **共通バリデーション**：`4 <= t <= 50`、`50 <= D <= 2000`、`W > 2t + 20`、`open-shelf` は `0 <= shelfCount <= 8` かつ `H > (shelfCount + 2)t + 20`（棚枚数不正時は高さエラーを重ねて出さない）、`simple-box` は `H > 2t + 20`、`u-rack` は `H > t + 20`。
- **① オープンシェルフ（`open-shelf`）**：
  - `top-over`（デフォルト）：天板 `W×D` ×1、底板 `W×D` ×1、側板 `(H-2t)×D` ×2、棚板 `(W-2t)×D` ×`shelfCount`
  - `side-through`：側板 `H×D` ×2、天板 `(W-2t)×D` ×1、底板 `(W-2t)×D` ×1、棚板 `(W-2t)×D` ×`shelfCount`
  - 内寸：幅 `W-2t`、高さ `H-2t`、奥行 `D`、1段高さ `(H - (shelfCount + 2)t) / (shelfCount + 1)`
- **② シンプルボックス（`simple-box`）**：
  - `top-over`（デフォルト）：天板 `W×D` ×1、底板 `W×D` ×1、側板 `(H-2t)×D` ×2、背板（有のとき）`(W-2t)×(H-2t)` ×1
  - `side-through`：側板 `H×D` ×2、天板 `(W-2t)×D` ×1、底板 `(W-2t)×D` ×1、背板（有のとき）`(W-2t)×(H-2t)` ×1
  - 内寸：幅 `W-2t`、高さ `H-2t`、奥行 `hasBackPanel ? D - t : D`
- **③ コの字ラック（`u-rack`）**：
  - `top-over`（デフォルト）：天板 `W×D` ×1、側板 `(H-t)×D` ×2
  - `side-through`：側板 `H×D` ×2、天板 `(W-2t)×D` ×1
  - 内寸：幅 `W-2t`、高さ `H-t`、奥行 `D`

### 5.3 2Dギロチンカット最適化エンジン（`src/domain/packing/guillotine.ts`）
- 母材は `L = max(lengthMm, widthMm)` を X 軸（木目方向）、`W = min(lengthMm, widthMm)` を Y 軸に正規化。
- 内部演算は 0.1mm 整数、面積集計・比較は `0.1mm²` 整数で行う。
- 木目制約：`long-edge`（長辺をX軸固定）、`short-edge`（短辺をX軸固定）、`free`（90度回転可）。
- ギロチン分割：自由矩形を1本の端から端までの直線（Horizontal / Vertical）で分割し、切り代 `kerf` を消費（端ぴったり時はカット不要・切り代なし）。
- 4種のソート順 × 4種の分割ルール（`SLAS` / `LLAS` / `horizontal` / `vertical`）＝16戦略を評価し、`unplacedParts.length` → `totalSheets` → `totalWasteArea`（整数）→ `totalCutCount` の優先順で最良レイアウトを選出する。

### 5.4 ホームセンター定番規格の自動選択（`src/domain/packing/autoSelect.ts`）
- 定番7規格すべてに `packGuillotine` を実行し、`compareCandidates` で以下優先順にソート：
  1. **未配置数（`unplacedParts.length`）が少ない順**（全配置可能＝0が最優先。全規格不可時も最も未配置が少ない規格が先頭になる）
  2. **総板面積（`totalStockAreaMm2`）が最小**
  3. **枚数（`totalSheets`）が少ない方**
  4. **カット回数（`totalCutCount`）が少ない方**
- `recommended` は最上位の配置可能候補（全規格で収まらない場合は `null`）。

---

## 6. UI / 画面設計

### 全体レイアウト（レスポンシブ 2カラム）
- **ヘッダー**：`itadori` ロゴ、入力モード切替タブ（`かんたん家具設計` / `自由パーツ入力`）、`カット依頼表を印刷` ボタン（入力エラーまたは未配置時は無効）、`初期化` ボタン
- **左ペイン（入力・設定エリア）**：
  - 家具設計モード：上段に定番見本の一括読込エリア（`まずは見本から試す（1タップ入力）`、非トグルチップ＋3状態表示）、下段に `基本の形`（3テンプレート選択トグル）、外寸（入力例つき）、板厚、棚枚数／背板、組み方（天板の違いの説明つき）、2D正面プレビュー＋内寸、パーツ確認表＋自由編集へのコピー
  - 自由パーツ入力モード：共通板厚欄＋パーツ追加・編集・削除テーブル
  - 板材・カット設定パネル：自動おすすめ／手動指定、切り代（計算例つき）、木目・板取り図・歩留まりの折りたたみ用語説明
- **右ペイン（板取り結果・図面エリア）**：
  - サマリーカード（推奨規格・必要枚数・歩留まり・カット回数）
  - 定番規格の比較バー（折りたたみ `<details>` 表示。別規格を一時プレビュー可能とし、**板取り結果に影響する設計変更（切り代・パーツ寸法/枚数/木目・家具パラメータ変更）時は最新のおすすめ規格へ自動リセット**する。パーツ名のみの変更では保持）
  - 未配置エラーバナー
  - 板材ごとの SVG カット配置図（木目矢印・パーツ寸法・カット線・端材寸法）
- **フッターおよび印刷専用ビュー（`PrintCutSheet` / `@media print`）**：
  - 白黒印刷・A4出力に最適化したカット依頼表（作成概要・パーツ明細・カット図）
  - DIY向けの簡潔な免責注記（「計算結果は参考値です。実際の木材の反り・寸法公差・ノコ刃の厚みや強度を確認のうえ安全に作業してください」）をフッターおよび印刷シートに表示する
- **公開用メタ情報（`index.html`）**：
  - `meta description`、OGP（`og:title`, `og:description`, `og:type`, `og:locale`, `og:url`, `og:image`）、Twitter Card（`summary_large_image`）、`public/favicon.svg`、`public/ogp.png`

---

## 6.5 v1.1 追加仕様（集客・共有・フィードバック基盤）

関連意思決定：`docs/05_improvement_cycle_01.md`（6ロール改善会議 Cycle 1）

### ① 定番 DIY プリセット 3 種（`src/domain/constants.ts` / `src/state/presetStatus.ts` / `FurnitureForm.tsx`）
`FURNITURE_PRESETS` として以下 3 種を定義し、`FurnitureForm` 上部に淡色枠（`.preset-box`）で分離したワンタップ見本読込エリア（`まずは見本から試す（1タップ入力）`）を配置する（すべて既存 `FurnitureInput` 互換・バリデーションエラー 0 件・定番規格に収まる寸法）。
- **UI 分離（v1.1.2 / `docs/07_improvement_cycle_02_preset_ux.md`）**：
  - 上段プリセットボタンは下段の `基本の形`（3テンプレート選択トグル）との誤認を防ぐため緑トグル（`aria-pressed`）を付与せず、`preset.furniture` から導出した副表記（例：`コの字ラック・幅600`）つきの一括読込チップ（`type="button"`）とする。
  - 注記で「下の『基本の形』と寸法・板厚・組み方が見本どおりに切り替わる」旨を明記し、下段は `<fieldset className="shape-group"><legend>基本の形</legend>` として緑トグル（`aria-pressed="true"`）を下段のみに限定する。
  - 状態表示は React 非依存の純粋関数 `resolvePresetStatus(f, basePresetId)`（`src/state/presetStatus.ts`）と `matchingPresetId(f)` で 3 状態（①全一致時：`✓「〇〇」の見本を適用中`＋該当チップ枠強調、②読込後の変更時：`「〇〇」をベースに調整中`＋`見本に戻す`ボタン、③未適用時：空テキスト）を常時マウントの `role="status"` に描画する。`basePresetId` は `App.tsx` の非永続ローカル state とし、`localStorage`（`itadori.v1`）および共有URL（`#s=...`）には含めない（`初期化`・`自分の設計に戻る` でリセット）。
1. **モニター台（机上ラック）**：`u-rack` / `W: 600, H: 100, D: 220, t: 18, top-over`（300×910 1枚で収まる）
2. **A4本棚（3段）**：`open-shelf` / `W: 600, H: 1050, D: 280, t: 18, shelfCount: 2, top-over`（1段内寸高さ 326mm で A4 ファイル対応）
3. **玄関ラック（2段）**：`open-shelf` / `W: 700, H: 450, D: 280, t: 18, shelfCount: 1, top-over`（幅内寸 664mm・1段高さ 198mm で靴収納対応）

### ② 設計シェア URL（`src/state/shareUrl.ts` / `useItadoriState.ts`）
- **URL 形式**：`<origin><pathname>#s=<base64url(JSON)>`（ハッシュフラグメントを使用し、サーバーアクセスログに設計内容を残さない）。
- **エンコード（`encodeShareHash(state: State): string | null`）**：
  - 現在の `State` を UTF-8 → Base64URL 化（`+`→`-`, `/`→`_`, `=` 除去）。
  - `#s=...` 全体が **`MAX_SHARE_HASH_LENGTH = 4096` 文字（4KB）** を超える場合は `null` を返し、UI で共有不可の案内を表示する。
- **デコード（`decodeShareHash(hash: string): State | null`）**：
  - `#s=` 接頭辞がない、または `hash.length > 4096` の場合は即 `null`。
  - デコード・JSON パース失敗時は `null`。
  - **UI DoS 防御上限**：`parts` が **`MAX_SHARE_PARTS_ROWS = 50` 行** を超える場合は途中で切らず安全のため `null`（無効扱い）とする。各パーツ `name` は **`MAX_PART_NAME_LENGTH = 40` 文字** に切り詰める。
  - 値検証は `persistence.ts` のホワイトリスト復元ロジックを再利用し、React 標準描画（XSS 防止）で扱う。
- **`localStorage` 非上書き保護（`src/state/session.ts`）**：
  - 共有閲覧判定・保存可否・編集時移行・`#s=` 消去は React 非依存の純粋関数 `session.ts` に切り出し、`useItadoriState` がそれを呼び出す。
  - 起動時に有効な `#s=...` がある場合は一時閲覧状態（`isSharedView = true`）で表示し、**訪問者自身の `localStorage`（`itadori.v1`）を上書きしない**。
  - 共有閲覧中は画面上部に案内バナー＋「自分の設計に戻る」ボタンを表示する。
  - ユーザーが編集操作を行った時点で `isSharedView = false` とし、`localStorage` へ保存開始＋`history.replaceState` で `#s=...` をクリアする。
  - ※補足：UUID形式のパーツIDでは約22行で4096文字上限に先に到達する（安全側で動作）。ID短縮による実質行数拡張は v1.1.1 以降で検討。
- **コピー導線**：`CuttingLayoutView` 下（「店頭提示用の依頼表を見る」横）に「設計URLをコピー」ボタンを配置（エラー時・4KB超過時は無効または案内表示）。

### ③ 3 問フィードバック外部リンク導線
- `src/domain/constants.ts` に `FEEDBACK_FORM_URL` 定数を定義する：
  - `https://docs.google.com/forms/d/e/1FAIpQLScpZjC9pv_IOYnu7hWTSa5vFRZNa_Jmmc_yvq4xqikgFwQfMA/viewform`（短縮URL：`https://forms.gle/QWGCVrNx9idW4yxU9`）
  - ※空文字のときはリンクを非表示にする安全制御も維持する。
- URL 設定時、結果エリア下（依頼表ボタン周辺）とフッターに匿名 3 問 Google フォームへの外部リンク（`target="_blank" rel="noopener noreferrer"`）を配置する。
- **iframe 埋込は禁止**（`public/_headers` の厳格 CSP を一切緩和せず維持するため）。

---

## 7. セキュリティ・永続化・環境変数方針
- 外部API通信・認証・機密環境変数は一切不要（完全静的SPA）。
- **`localStorage`（`src/state/persistence.ts`）**：キー `itadori.v1`。壊れた JSON は全体初期化、スキーマ不整合や欠損フィールドは**項目単位で既定値へフォールバック**し、重複パーツIDの再採番・スキーマ外キーの破棄を行う。また非セキュアコンテキスト（LAN HTTP等）で `crypto.randomUUID()` が使えない場合はフォールバックID生成（`newPartId`）を使用する。
- **静的セキュリティヘッダー（`public/_headers`）**：
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Content-Security-Policy: default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; frame-ancestors 'none'; base-uri 'self';`
  - ※Cloudflare Web Analytics（Cookie レス計測）のビーコンのみ許可。インライン `style` 属性は使用していないため `style-src 'self'` で保護する。

---

## 8. 完了条件（Acceptance Criteria）
- [x] `npm run build` / `npx tsc --noEmit` / `npm test`（354件）がエラーなく通る
- [x] 3種の家具テンプレート・2Dギロチンカット不変条件・自動選択・永続化耐性・比較バー自動リセットがテストで検証されている
- [x] ブラウザ上でリアルタイム再計算・リロード復元・印刷プレビュー・厳格CSP（違反ゼロ）が動作する
- [x] v1.0 リリース完了（`https://itadori-5uu.pages.dev`）
- [x] **v1.1 完了条件（2026-12-14 達成）**：
  - `vitest@^5.1.2` 更新後、`npm audit --audit-level=high`（`--omit=dev` なし）が脆弱性 0 件でパスする（Cloudflare Pages ビルドコマンドも `--omit=dev` 撤廃済み）
  - 定番プリセット 3 種すべてがエラー 0 件かつ定番規格に配置可能であること、および `matchingPresetId` をテストで検証済み
  - `shareUrl.ts` / `session.ts` の往復一致・4KB/50行/40字上限・破損URL耐性・XSS・共有閲覧時の `localStorage` 非上書きがテストで検証済み
  - `public/ogp.png`・`og:image`・`twitter:card`・外部フィードバックリンク（`rel="noopener noreferrer"`）が反映され、`public/_headers` の CSP 無変更で本番デプロイ済み
- [x] **v1.1.2 完了条件（プリセット × 基本の形 UI 改善・`fix/preset-ui-clarity`）**：
  - 上段プリセットの緑トグル（`aria-pressed`）廃止・形予告つきチップ化、下段 `<fieldset><legend>基本の形</legend>` 新設（緑トグルは下段のみ）、3状態表示（適用中／ベースに調整中＋見本に戻す／未適用）とリセット動作が単体テスト・実ブラウザ（PC・375px）で検証済み（全484テストパス）
  - Apple `container`（`node:22-slim`）で `npm ci --ignore-scripts` / `tsc` / 全テスト / `build` / `npm audit --audit-level=high`（0件）通過、`public/_headers`（厳格 CSP）無変更を確認済み
