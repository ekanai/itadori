# 03. 進捗・ハンドオフログ（Status & Handoff）

- **案件名**：itadori（DIY家具設計＆板取り最適化シミュレーター）
- **現在フェーズ**：`v1.1.2 本番公開完了（2026-12-15）・フィードバック受付中`
- **公開URL**：`https://itadori-5uu.pages.dev`（Cloudflare Pages）
- **次のアクション**：フィードバック・Web Analytics の推移を見て v1.1.1 / v1.2 の優先度を決める

---

## タスクボード

### Ready for Codex（v1.1 新規実装待ち）
- [x] `docs/02_design.md` セクション 6.5 に基づく v1.1 実装（作業ブランチ `feat/v1.1`、Codex, 2026-12-14）：
  - `FURNITURE_PRESETS`（モニター台・A4本棚・玄関ラック）定義＆ `FurnitureForm` への1タップ読込 UI
  - `src/state/shareUrl.ts`（`#s=...` エンコード/デコード、4KB/50行/40字上限、`parseSavedState` 検証流用）＋ `shareUrl.test.ts`
  - `useItadoriState.ts` / `App.tsx`：共有URL一時閲覧（`localStorage` 非上書き＋「自分の設計に戻る」バナー＋編集時保存移行）＆「設計URLをコピー」ボタン
  - `index.html` の `og:url` / `og:image`（`/ogp.png`）/ `twitter:card` 更新、`FEEDBACK_FORM_URL` 定数（今回のユーザー指示を優先して初期値は空文字）＋結果下・フッターの外部リンク導線（`rel="noopener noreferrer"`、空文字時は非表示）

### Ready for User（マージ承認待ち：`fix/feedback-form-url`）
- [x] `docs/02_design.md` セクション 6.5 ③ の新 Google フォーム URL へ差し替え（Antigravity・ユーザー明示指示により直接実装、作業ブランチ `fix/feedback-form-url`）：
  - `src/domain/constants.ts` の `FEEDBACK_FORM_URL` を `https://docs.google.com/forms/d/e/1FAIpQLScpZjC9pv_IOYnu7hWTSa5vFRZNa_Jmmc_yvq4xqikgFwQfMA/viewform` へ更新
  - `src/domain/constants.test.ts` の期待パスを新 URL に合わせて更新
  - Apple `container`（`1.7.1` / `node:22-slim`）で `npm ci --ignore-scripts && npx tsc --noEmit && npm test && npm run build && npm audit --audit-level=high` 全通過（15ファイル・484件成功、脆弱性 0 件、`public/_headers` 無変更）
- [ ] 人間承認後、`main` へマージ・push・`fix/feedback-form-url` 削除

### Ready for Claude Code（v1.1 負債解消・テスト拡充・検証・完了）
- [x] `vitest` を `^5.1.2` へ更新（`vite@6.4.6` 互換・全テスト＆ビルド確認）（Claude Code, 2026-12-14）
- [x] `shareUrl.ts` の異常系・UI DoS 境界値テスト拡充（4096/4097文字、50/51行、40/41文字名、不正UTF-8/Base64URL、XSS文字列、共有閲覧時の `localStorage` 非上書き検証）
- [x] `FURNITURE_PRESETS` 全3種のエラー0件・定番規格配置可能テスト、外部リンク `rel="noopener noreferrer"`・CSP 無変更確認

### Ready for User（公開時チェック・完了）
- [x] Cloudflare Pages の Metrics タブから **Web Analytics** を有効化（2026-12-14 Cloudflare API で `web_analytics_tag` 有効化を確認済み）
- [x] **【v1.1 公開直前に必須】** Google フォームを「非公開」→「公開（回答受付 ON）」へ切替え（ユーザー, 2026-12-14。未ログインで HTTP 200 を確認）（作成済み：`docs/02_design.md` セクション 6.5 ③）
- [x] `FEEDBACK_FORM_URL` に設計書6.5③のURLを設定済み（Claude Code, 2026-12-14）

### Backlog（v1.1.1 / v1.2 / v2.0）
- [ ] （v1.1.1）板取り図 PNG 保存、共有URLのパーツID短縮（実質行数の拡張）
- [ ] （v1.2）要望上位機能（2Dマス目ビルダー / 1D角材 2×4対応）
- [ ] （v2.0・人間承認必須）手書き絵・写真からの自動プロット（Pages Functions + Turnstile + Vision LLM + 月額上限）

### Done
- [x] v1.1.2 定番DIY見本と基本の形の UI 分離・3状態フィードバック実装＆本番公開（`cb72bc3`、全484テスト、`npm audit` 0件、`fix/preset-ui-clarity` 削除済み）（2026-12-15）
- [x] X（`@miuhiiz_work`）で初回告知ポスト公開（`https://x.com/miuhiiz_work/status/2132499532885975180`）（ユーザー, 2026-12-15）
- [x] 副業・個人開発用 X アカウント開設＆設定完了（`https://x.com/miuhiiz_work`）（ユーザー, 2026-12-15）
- [x] 初回開発記を Zenn で公開（`https://zenn.dev/miu_kanai/articles/8dbf17aa05d5f7`）（ユーザー, 2026-12-15）
- [x] 初回開発記を Note で公開（`https://note.com/miuhiiz/n/nf92e39ed6acc`）（ユーザー, 2026-12-14）
- [x] 定番DIYプリセットの選択表示（`matchingPresetId` / `aria-pressed`）修正＆全依存 `npm audit` 通過デプロイ（`858cb87` / `66a2e79e`、全466テスト）（2026-12-14）
- [x] Cloudflare Pages ビルドコマンドの `--omit=dev` 撤廃（全依存 `npm audit --audit-level=high` へ復帰）＆ `docs/02_design.md` 最終同期（Antigravity, 2026-12-14）
- [x] `vitest@5.1.2` 更新・`npm ci` / tsc / build / 全453テスト / `npm audit --audit-level=high` 0件（Claude Code, 2026-12-14、`feat/v1.1`）
- [x] v1.1 レビュー・`FEEDBACK_FORM_URL` 設定・共有セッションの純粋関数化・境界値/セキュリティテスト74件追加（全453件成功）（Claude Code, 2026-12-14、`feat/v1.1`）
- [x] v1.1 Codex担当実装・25件の単体テスト追加・全379件成功・共有閲覧の保存保護をブラウザ検証（Codex, 2026-12-14、`feat/v1.1`）
- [x] v1.1 設計完了（`docs/02_design.md` セクション 6.5 追記・`public/ogp.png` 準備）（Antigravity, 2026-12-14）
- [x] 6ロール仮想チームによる改善会議 Cycle 1 完了（`docs/05_improvement_cycle_01.md` 作成）（Antigravity + 6ロール, 2026-12-14）
- [x] Cloudflare Pages 本番デプロイ完了（`https://itadori-5uu.pages.dev`：`npm ci` / `npm audit --omit=dev --audit-level=high` / 全354テスト / `vite build` / `_headers` 適用すべて成功）（2026-12-08）
- [x] Cloudflare Web Analytics 用 CSP 許可追加（`public/_headers`）（Antigravity, 2026-12-08）
- [x] 公開前仕上げ（依存削除・プレビュー自動リセット・メタ情報/favicon・免責注記・セキュリティヘッダー・`.gitignore`）（Claude Code, 2026-12-08）
- [x] `docs/02_design.md` の設計書同期＆最新セキュリティアドバイザリ照合・`docs/04_release_checklist.md` 作成（Antigravity, 2026-12-08）
- [x] 静的プレビューによるユーザー実機確認（2026-12-08）
- [x] 初版コードの設計整合性レビュー・境界値／不変条件テスト拡充（21件→343件）・不具合修正（Claude Code, 2026-12-08）
- [x] Step 1〜5: MVP初版実装（Codex, 2026-12-08）
- [x] プロジェクト立ち上げ・企画書・ADR・設計書初版作成（Antigravity, 2026-12-07）

---

## 設計ドリフト / 要確認メモ
- 2026-12-08 時点の設計ドリフトはすべて `docs/02_design.md` へ反映済み。
- 2026-12-14：セクション6.5③のフォームURL設定に対し、今回のユーザー指示「初期値 \"\"」を優先し `FEEDBACK_FORM_URL = ""` とした。公開時のURL設定が必要。その他のデータモデル・計算アルゴリズムの変更はなし。
  → 同日 Claude Code が設計書どおりの URL を設定し解消。
- 2026-12-14：共有URLの実効上限。UUID形式のパーツIDでは **約22行**（短いIDでも約32行）で4096文字に達し、50行上限より先に効く。仕様違反ではないが、UIの案内文「パーツ50行・URLハッシュ4096文字まで」は実態より楽観的。v1.1.1 以降で共有時のID短縮（デコード時に再採番）を検討。

---

## AI間ハンドオフログ

### 2026-12-15 | Antigravity：フィードバックフォーム URL 差し替え実装・コンテナ検証＆印刷 PDF 実機確認（ブランチ `fix/feedback-form-url`）
- **背景**：別 Google アカウントで作成していた旧フォームを差し替えるため、ユーザー側で新フォーム（`https://forms.gle/QWGCVrNx9idW4yxU9`）を再作成。ユーザー明示指示（「このまま Antigravity でやっちゃいますか」）に基づき作業ブランチ `fix/feedback-form-url` で直接実装・検証を実施。
- **新フォーム事前確認**：
  - リダイレクト先正規 URL：`https://docs.google.com/forms/d/e/1FAIpQLScpZjC9pv_IOYnu7hWTSa5vFRZNa_Jmmc_yvq4xqikgFwQfMA/viewform`
  - 未ログイン GET で **HTTP 200**、タイトル「家具設計ツールに関するアンケート」、メールアドレス入力欄なし（匿名・PII 非収集）を確認済み。
- **実機確認結果（ユーザー実施＋PDF 確認）**：
  - 共有 URL コピー：問題なし。
  - A4 印刷 PDF（Gmail 添付「itadori | 家具設計と板取り.pdf」）：1ページに収まり、パーツ表・カット図・端材ハッチング・木目方向・免責注記ともに崩れ・文字重なりゼロを確認。
- **変更ファイル**：`docs/02_design.md`（6.5③）、`docs/03_status.md`、`src/domain/constants.ts`、`src/domain/constants.test.ts`（`public/_headers` は無変更）。
- **コンテナ検証**（`container CLI 1.7.1` 最新リリース一致・`status: running` / `node:22-slim` / `itadori-node-modules` ボリューム）：
  - `npm ci --ignore-scripts` / `npx tsc --noEmit` / `npm test` **15ファイル・484件成功** / `npm run build` 成功（JS 255.82 kB・gzip 81.56 kB）/ `npm audit --audit-level=high` **0 vulnerabilities**。
- **次工程**：人間承認後に `main` マージ・`origin/main` push（本番自動デプロイ）・`fix/feedback-form-url` 削除。

### 2026-12-15 | Antigravity：v1.1.2 Plan A 実装・コンテナ検証・実ブラウザ確認（ブランチ `fix/preset-ui-clarity`）
- **承認反映**：ユーザーより Plan A 承認を受け、`docs/02_design.md`（6 / 6.5① / 8）および `docs/07_improvement_cycle_02_preset_ux.md` を更新し、作業ブランチ `fix/preset-ui-clarity` を作成して実装。
- **主な変更**：
  - `src/state/presetStatus.ts`（新設）：純粋関数 `resolvePresetStatus`（`applied` / `modified` / `none` の3状態導出）と `nextBasePresetIdOnEdit`（リロード・共有URL直後からの編集引き継ぎ）を実装。`src/domain/`・`localStorage`（`itadori.v1`）・共有URL（`#s=...`）・`public/_headers`（CSP）は完全無変更。
  - `src/components/FurnitureForm.tsx` / `src/index.css`：上段を淡色枠 `.preset-box`（`まずは見本から試す（1タップ入力）`）へ分離し、緑トグル `aria-pressed` を廃止して形予告つきチップ（`コの字ラック・幅600` 等、UI側導出）に変更。下段に `<fieldset className="shape-group"><legend>基本の形</legend>` を新設し、緑トグルは下段のみに限定。常時マウントの `role="status"` に3状態（`✓「〇〇」の見本を適用中` / `「〇〇」をベースに調整中`＋`見本に戻す` / 空）を表示。
  - `src/App.tsx`：非永続ローカル state `basePresetId` を追加し、`初期化` および `自分の設計に戻る` 時にリセット。
  - テスト追加：`src/state/presetStatus.test.ts`（15件）・`src/components/FurnitureForm.test.tsx`（3件）。
- **コンテナ検証**（`container CLI 1.7.1` / `node:22-slim` / `itadori-node-modules` ボリューム）：
  - `npm ci --ignore-scripts` / `npx tsc --noEmit` / `npm test` **15ファイル・484件成功** / `npm run build` 成功（JS 255.80 kB・gzip 81.56 kB）/ `npm audit --audit-level=high` **0 vulnerabilities**。
- **実ブラウザ検証**（`http://localhost:5173`、コンソールエラー 0 件）：
  - PC（1280×800）：上段 `aria-pressed` 不在・下段「基本の形」のみ緑トグル、モニター台選択→オープンシェルフ変更で「『モニター台』をベースに調整中」＋「見本に戻す」遷移、「見本に戻す」でモニター台（コの字ラック 600×100×220）へ復帰を確認。
  - モバイル（375×812）：横スクロール溢れなし、全 `.preset-chip` 高さ実測 `44.24 px`（36px以上）。
- **マージ＆ブランチ削除（2026-12-15）**：人間承認を受け `fix/preset-ui-clarity`（`cb72bc3`）を `main` へ fast-forward マージし、`git branch -d fix/preset-ui-clarity` で削除完了（残ブランチは `main` / `origin/main` のみ、リモート作業ブランチなし）。`origin/main` へ push して本番デプロイ。

### 2026-12-15 | Antigravity + 6ロール仮想チーム：改善会議 Cycle 2（定番DIYプリセット × 基本の形 UI改善）
- **背景**：ユーザー実機報告「モニター台を選択 → コの字ラックが選択される → オープンシェルフを選択 → モニター台の選択が解除される（定番 × 基本の形の掛け合わせに見えてバグっぽい）」。
- **6ロール合意**（詳細：`docs/07_improvement_cycle_02_preset_ux.md`）：
  - 仕様方針：「定番DIY＝形・寸法・板厚・組み方の一括見本」を維持し、掛け合わせ化は構造矛盾・保守爆発のため不採用（Veto）。
  - UI抜本改善：上段（見本）の緑トグル `aria-pressed` を廃止して淡色枠＋形予告つきチップ化、注記に「下の『基本の形』も切り替わる」と明記、下段に `<fieldset><legend>基本の形</legend>` を新設して緑トグルは下段のみに限定。
  - 状態表示（推奨 Plan A）：`App.tsx` の非永続ローカル state（`basePresetId`）と既存 `matchingPresetId(f)` で「✓『〇〇』の見本を適用中」／「『〇〇』をベースに調整中＋`見本に戻す`」／未適用を `role="status"` で表示（ドメイン層・`localStorage`・共有URL `#s=...`・厳格 CSP は完全無変更）。ステートレス最小版（Plan B）も併記。
- **コンテナ確認**：`container --version` は `1.7.1`（最新維持）。`container system status` はサンドボックス制限（`launchctl` 不可）により未確認（実装・検証フェーズで改めて確認）。
- **次工程**：ユーザー承認（人間ゲート）後、`docs/02_design.md` 更新 → 作業ブランチ `fix/preset-ui-clarity` で改修・テスト。

### 2026-12-15 | Antigravity：全体ルール反映（Apple `container` 標準化・ブランチ整理・初回疎通確認）
- **ルール反映**：`AGENTS.md` / `CLAUDE.md` を全体ルール（Apple `container` CLI 標準・作業開始時更新チェック・ブランチ/worktree 削除ルール）に合わせて更新。
- **ブランチ整理**：`main` へマージ済みだったローカルブランチ `claude/initial-review`（`73f885e`）を `git branch -d` で削除。残ブランチは `main`（および `origin/main`）のみ、worktree はメインのみであることを確認。
- **コンテナ初回疎通確認（成功）**：
  - 実行環境：`container CLI version 1.7.1`（`status: running`・最新リリースと一致）＋ `node:22-slim`（**Node `v22.24.0`**［2026-12-09 セキュリティリリース適用済み］／`npm 10.9.9`）、名前付きボリューム `itadori-node-modules` 自動作成・分離、`--rm` 実行。
  - 検証結果：`npm ci --ignore-scripts`（44 packages・1s）／`npx tsc --noEmit` 成功／`npm test` **13 ファイル・466 件成功**（548ms）／`npm run build` 成功（JS 254.22 kB・gzip 81.01 kB・622ms）／`npm audit --audit-level=high` **0 vulnerabilities**。

### 2026-12-14 | Claude Code：プリセットボタンの選択表示修正（v1.1.1）
- **不具合**（ユーザー報告）：定番DIYプリセット（モニター台等）を押すと青枠が出るが、フォーカスが外れると選択表示が消える。原因はプリセットボタンに `aria-pressed` が無く、青枠はフォーカスリングだっただけのため（テンプレートボタンは `aria-pressed` で緑表示）。
- **修正**：`src/domain/constants.ts` に `matchingPresetId(f)`（現在の `FurnitureInput` と全項目一致するプリセットID、なければ `null`）を追加し、`FurnitureForm` のプリセットボタンに `aria-pressed` を付与。既存の `button[aria-pressed="true"]` スタイル（緑）で表示。読込後に寸法・板厚・棚枚数・背板・組み方・テンプレートのいずれかを変えると選択表示は外れる。
- **テスト**：`constants.test.ts` に13件追加（読込直後3種／既定設計は不一致／8項目それぞれの変更で解除／手入力で全一致なら選択）。tsc・build・全466件成功。ブラウザでモニター台選択→フォーカス解除後も緑表示・幅変更で解除を確認。
- **設計書へ反映すべき変更点**：6.5①に「プリセットボタンは現在の家具入力と全項目一致する間だけ選択表示（`aria-pressed`）」を追記。

### 2026-12-14 | Claude Code：フィードバックフォーム公開の確認
- ユーザーによる公開設定変更後、フォーム URL が未ログインで **HTTP 200**（前回 401）。タイトル「itadori へのご意見・ほしい機能」、設問3問（ほしい家具・機能／迷った点／自由記述）、メールアドレス収集欄なし（匿名）。「Google にログインすると作業内容を保存できます」は任意の案内でログイン必須ではない。
- これにより 02_design.md セクション8 の v1.1 完了条件はすべて充足。

### 2026-12-14 | Claude Code：v1.1 本番公開
- `feat/v1.1` を `main` へ fast-forward マージ（`80e94a5`）し、main で build・全453テスト成功を再確認後 `origin/main` へ push。`feat/v1.1` もリモートへ push。
- Cloudflare Pages 自動デプロイ反映を確認：本番 `index.html` のバンドル名がローカルビルドと一致（`index-qeWmNGN1.js`）、バンドルにフォーム URL を含む、`/ogp.png` 200、CSP ヘッダーは v1.0 と同一。
- **要対応**：フィードバックフォーム URL が未ログインのアクセスで **HTTP 401**（Google ログイン要求）。フォームの公開設定（回答者の制限・公開状態）を見直すこと。リンクは表示されるがログイン壁になる。

### 2026-12-14 | Claude Code：vitest 5 更新・npm 検証（前エントリの未確認事項を解消）
- **実行環境**：ユーザー方針により **端末へ Node/npm をインストールしない**。Codex 同梱 Node v24.22.3 ＋ npm 12.2.3 本体（registry.npmjs.org の tarball を一時フォルダへ取得し、レジストリ公表の sha512 integrity と一致を確認）で実行。npm キャッシュも一時フォルダに向け、`~/.npm` 等は使用していない。
- **更新**：`npm install -D vitest@^5.1.2` → `vitest@5.1.2`（`@vitest/mocker` を含め `vite@6.4.6` に dedupe。vitest 5.1.2 の peer は `vite ^6.4.0 || ^7 || ^8` で互換）。`package-lock.json` は npm が再生成（+120/−323 行、依存 45 パッケージ）。`package.json` は npm によりキーがアルファベット順に整列された以外は vitest の版のみ変更。
- **確認結果**（すべて成功）：
  - `npm ci`：44 パッケージ追加・lockfile と package.json の整合 OK（2026-12-08 の lockfile 手編集の未確認事項もこれで解消）
  - `npx tsc --noEmit`：成功
  - `npm run build`：成功（JS 254.06 kB・gzip 80.92 kB）
  - `npm test`：13 ファイル・453 件成功（vitest 5.1.2、テストコードの修正不要）
  - `npm audit --audit-level=high`（`--omit=dev` なし）：**0 vulnerabilities**（v1.0 時点の `vitest@3.2.7` 配下 3 件は解消）
- **補足**：npm 12 は既定で install スクリプトを実行しない（`esbuild` の postinstall・`fsevents`）。`esbuild` は `@esbuild/darwin-arm64` のバイナリで動作し、ビルド・テストとも問題なし。Cloudflare Pages の npm 版で挙動が変わる可能性は低いが、初回デプロイのビルドログは確認すること。
- **設計書へ反映すべき変更点**：セクション8 v1.1 完了条件の「`vitest@^5.1.2` 更新後、`npm audit --audit-level=high` 0 件」は充足。残る未チェック項目はフォーム公開後の本番確認（OGP・外部リンク・CSP 無変更での動作）。

### 2026-12-14 | Claude Code：v1.1 レビュー・負債解消・テスト拡充
**確認コマンド**：`tsc --noEmit` 成功／`tsc --noEmit && vite build` 成功（JS 254.06 kB・gzip 80.92 kB）／`vitest run` 13ファイル・**453件成功**（379→453）。
※作業端末には npm/node が PATH に無いため、Codex 同梱の Node v24.22.3 で `node_modules/.bin` の tsc・vite・vitest を直接実行した（package.json の scripts と同内容）。

#### 1. FEEDBACK_FORM_URL
- `src/domain/constants.ts` に 02_design.md 6.5③ の Google フォーム URL を設定。空文字時に非表示とする分岐（`App.tsx` の `FeedbackLink`）は維持し、テストで検証。
- **注意**：Ready for User の「フォームを公開に切替」が未完了のまま main へマージすると、本番の導線が閲覧不可ページになる。

#### 2. vitest ^5.1.2 更新 —— **未実施（未確認）**
- 作業端末に npm 本体が存在しない（PATH・Codex 同梱ランタイム・キャッシュとも無し）。vitest 5 は依存ツリーが変わるため、npm 無しでは `node_modules` と `package-lock.json` を正しく更新できない。
- `package.json` だけを `^5.1.2` に書き換えると lockfile と不一致になり、Cloudflare Pages の `npm ci` が失敗するため **変更していない**（`vitest@3.2.7` のまま）。
- **未確認事項**：`vite@6.4.6` との互換、vitest 5 での全テスト・ビルド、`npm audit --audit-level=high`（`--omit=dev` なし）0件。npm がある環境で次を実行すること：
  1. `npm install -D vitest@^5.1.2`
  2. `npm ci && npx tsc --noEmit && npm run build && npm test`
  3. `npm audit --audit-level=high`
- 今回追加したテストは vitest 3 の安定 API（`vi.stubGlobal` / `vi.doMock` / `vi.resetModules` / `import.meta.glob` の `?raw`）のみを使用。

#### 3. 改修（リファクタリング・軽微な不具合）
| # | 内容 | 理由 |
| --- | --- | --- |
| 1 | `src/state/session.ts` を新設し、共有閲覧の判定・保存可否・編集時の移行・`#s=` 消去を React 非依存の純粋関数に切り出し。`useItadoriState.ts` はこれを呼ぶだけに変更（挙動は不変） | `localStorage` 非上書き保護を node 環境の Vitest で直接検証できるようにするため |
| 2 | `SheetDiagramSvg.tsx` の SVG `<title>` の子要素が配列（テキスト＋値）になっていたのをテンプレート文字列1つに変更 | React 19 が `<title>` の children 配列に警告を出す（SSR 描画テストで検出）。ツールチップ文言は同じ |

#### 4. 追加テスト（74件）
- `src/state/shareUrl.security.test.ts`（41件）：プリセット3種・小数/0/多言語名の往復一致／エンコード結果が4096以内で最大の状態は成功・1バイト増で `null`／4096文字（Base64URLとして成立しない長さ）・4097文字以上・100万文字の拒否／50行許容・51行拒否（不正行でも途中で切らない）、有効な51行のエンコード `null`、実パーツは4096が先に効くこと／名前40・41文字（ASCII・全角・サロゲートペア）／標準Base64記号・空白・%エンコード・非ASCII・接頭辞違いの拒否／不正UTF-8（overlong・単独サロゲート・途中切れ・F5以上）／不正JSON 10種／深いネスト・巨大数値は例外なしで `collectPlanErrors` が計算前に停止／`__proto__`・`constructor` によるプロトタイプ汚染なし／XSS文字列5種は文字列のまま復元され、React 描画でエスケープされる。
- `src/state/session.test.ts`（11件）：共有URL起動時は `setItem` を一度も呼ばず保存データ不変／無効ハッシュ7種では自分の保存データを復元／編集時に共有閲覧終了＆保存開始／`localStorage` 例外時も落ちない／`#s=` のみ `replaceState` で消去しクエリ保持。
- `src/domain/constants.test.ts`（+14件）：プリセット3種の全項目が設計書6.5①と一致、**切り代4種×3種すべて**で入力エラー0件・定番規格に全パーツ配置可能、`FEEDBACK_FORM_URL` が https の docs.google.com の指定パス。
- `src/security.test.ts`（8件）：`App` を `renderToStaticMarkup` で描画し、外部リンクすべてに `target="_blank" rel="noopener noreferrer"`／URL 空文字時はリンク非描画／共有URL起動時の描画で `localStorage` 書き込みなし／全ソースの `target=` に `rel` が伴い `iframe`・`dangerouslySetInnerHTML`・`innerHTML=`・`eval(` が無い／`public/_headers` の CSP が v1.0（02_design.md セクション7）と完全一致・`frame-src`/Google ドメイン/`unsafe-*` 無し・他4ヘッダー維持／`index.html` の `og:image`・`twitter:card`・インラインスクリプト無し。

#### 5. セキュリティ確認結果
- `git diff main -- public/_headers` 差分なし（CSP 無変更）。iframe 埋込なし。
- ブラウザ（dev サーバー）確認：XSS 名を含む共有URLで開く → バナー表示・`localStorage` 不変・`<img>` 生成ゼロ・外部リンク2件とも `_blank`＋`noopener noreferrer` → 切り代を変更すると `#s=` が消え、その設計が保存される。コンソールエラーなし。
- **未確認**：`npm audit --audit-level=high`（npm 無し）、vitest 5 での動作、本番 CSP 下での v1.1 動作（`dist` を `_headers` 付きで配信しての確認は未実施）。

#### 設計書（02_design.md）へ反映すべき変更点
1. ディレクトリ構成に `src/state/session.ts`（共有閲覧セッションの純粋関数）と `session.test.ts`・`shareUrl.security.test.ts`・`src/security.test.ts` を追記。
2. 6.5②：「共有閲覧判定・保存可否・`#s=` 消去は `session.ts` の純粋関数で行い、`useItadoriState` はそれを呼ぶ」旨。
3. 6.5②：4096文字上限が実際には50行より先に効く（UUID IDで約22行）。案内文言またはID短縮の方針を決めて追記。
4. 6.5③：`FEEDBACK_FORM_URL` は設定済み（「空文字のときは非表示」の安全制御は維持）。
5. セクション8 v1.1 完了条件：vitest 更新・`npm audit` 以外は充足。

### 2026-12-14 | Codex → Claude Code（v1.1 新規実装完了）
- **ブランチ**：クリーンな `main` から `feat/v1.1` を作成。Codex担当タスクを完了。
- **実装**：
  - 定番プリセット3種を全 `FurnitureInput` 項目つきで定義し、家具フォーム上部のボタンで一括読込。
  - React・DOM非依存の `shareUrl.ts` を追加。UTF-8 / Base64URL、ハッシュ4096文字・パーツ50行の上限を送受信で強制。不正行の除去前に行数を検証し、超過は `null`。名前はUnicodeコードポイントで40文字に切り詰め（絵文字を分断しない）。`parseSavedState` のホワイトリスト・項目別フォールバック・重複ID再採番を再利用。
  - 起動時の有効な共有ハッシュを一時閲覧し、その間は保存effectを抑止。バナーから自分の保存設計に復帰。各編集操作はフックの共通setterを通り、保存開始と `history.replaceState` によるハッシュ解除を行う。規格プレビュー・依頼表表示・URLコピーは閲覧状態を維持。
  - 結果下にコピー操作・上限案内を追加。クリップボード利用失敗時は選択可能なURLを表示して手動コピーに対応。
  - OGP・Twitter Cardを配置済み1200×630画像へ設定。フィードバックリンクは結果下・フッターで共通描画し、URL設定時のみ `target="_blank" rel="noopener noreferrer"` で表示。
- **検証結果**：
  - `npx tsc --noEmit` / `npm run build` / `npm test` 全成功。Vitest **10ファイル・379件**（既存354件＋共有URL21件＋プリセット4件）。
  - 共有URLテスト：家具・日本語/絵文字を含む自由パーツの往復、不正JSON/Base64URL/UTF-8、4095/4096/4097文字、50/51行、40文字の名前保持と超過切詰め、ホワイトリスト復元。4096文字ちょうどはペイロード長が4n+1となり正規Base64URLではないため拒否。
  - プリセットテスト：全3種の入力エラー0件・定番規格への配置、モニター台300×910の1枚、本棚の1段326mm・玄関ラックの幅664mm/1段198mm。
  - 実ブラウザ：自分の幅777mm/高さ1050mmの設計を保存 → 共有モニター台600mm/100mmを起動 → URLコピーと依頼表を表示 →「自分の設計に戻る」で777mm/1050mmを復元。再度共有設計を起動して650mmに編集するとバナー・ハッシュが消え、再読込後も650mm/100mmを保持。コピーしたURLは期待する共有URLと一致。
  - `_headers` を実HTTPヘッダーとして付与したローカル本番ビルドで上記を検証し、コンソールの警告・エラー0件。`public/_headers` は `main` と差分なし、`dist/_headers` / `dist/ogp.png` は元ファイルと一致。フォームURL空文字時のリンク非表示も確認。
  - `git diff --check` 成功。`package.json` / `package-lock.json` / 既存永続化パーサ・板取り計算は変更なし。
- **検証環境**：端末にnpmがなく、アプリ同梱NodeではmacOSの署名制約によりRollupネイティブモジュールがロード不可だったため、一時ディレクトリへNode **22.23.4** / npm **10.9.9** を用意して上記コマンドを実行。プロジェクト依存への追加なし。
- **設計差分・補足**：フォームURLの初期値のみユーザー指示を優先して空文字（上記メモ参照）。`src/domain/constants.test.ts` とバナー・操作列のCSSを追加。共有上限はエンコード時にも適用。
- **未確認・後続範囲**：Vitest更新・全依存 `npm audit` / 最新脆弱性照合は今回未実施（Claude Code担当の後続タスク）。フォーム実URLの遷移・回答受付、SNS上のOGP取得、スマホ実機・紙への印刷は未確認。クリップボード拒否時の案内は実装済みだがブラウザで拒否状態の再現は未実施。公開・マージ・pushは未実施。

### 2026-12-14 | Antigravity → Codex / Claude Code（v1.1 開発開始）
- **目的**：6ロール改善会議（`docs/05_improvement_cycle_01.md`）の承認を受け、v1.1（集客・共有・要望回収ループ＋`vitest` 負債解消）を実施する。
- **参照ドキュメント**：`docs/02_design.md`（セクション 6.5 追記済み）、`docs/05_improvement_cycle_01.md`、`AGENTS.md`、`CLAUDE.md`
- **重要制約（Veto 条件）**：
  - `public/_headers` の厳格 CSP は**変更しない**（フィードバックは iframe 埋込禁止、必ず `target="_blank" rel="noopener noreferrer"` の外部リンク）。
  - 設計シェア URL は `#s=...` ハッシュ方式とし、4KB（4096文字）・50行・パーツ名40文字上限を厳守。共有URL閲覧時に訪問者の `localStorage`（`itadori.v1`）を即上書きしないこと。
  - `public/ogp.png` は静的ファイルとして配置済み。

### 2026-12-08 | Antigravity：Cloudflare Pages 本番リリース完了（v1.0）
- **公開URL**：`https://itadori-5uu.pages.dev`（Deployment `3cc49af2-000e-46ac-8e6b-c3642a343b2e`）
- **ビルド検証結果（Node 22.23.4 / npm 10.9.9）**：
  - `npm clean-install` 成功（62 packages）
  - `npm audit --omit=dev --audit-level=high` 成功（本番依存の脆弱性 0 件）
  - `npm test`（Vitest）：**8ファイル・354件すべて成功**（1.74s）
  - `npm run build`：`index.html` 1.22 kB / CSS 5.07 kB / JS 249.99 kB（gzip 79.48 kB）
  - `public/_headers`：`Parsed 1 valid header rule.` を確認
- **後続メモ**：初回ビルドの全依存監査で `devDependencies` の `vitest@3.2.7` 配下（`tinypool` / `@vitest/mocker`）に脆弱性 3 件を検出。本番成果物には非同梱のため `--omit=dev` で先行公開済み。次回の改修時に `vitest@^5.1.2` へ更新予定。

### 2026-12-08 | Claude Code：公開前仕上げ・最終検証
**確認結果**：`tsc --noEmit` 成功／`tsc --noEmit && vite build` 成功（CSS 8.28→5.07 kB）／`vitest run` 8ファイル・354件成功。
※作業端末には npm/node が未インストールのため、Codex 同梱の Node v24.22.1 で `node_modules/.bin` の tsc・vite・vitest を直接実行した（package.json の scripts と同内容）。

#### 1. 未使用依存の削除
- `package.json` から `tailwindcss` / `postcss` / `autoprefixer` を削除、`tailwind.config.js` / `postcss.config.js` を削除。
- **見た目の維持**：Tailwind が実際に出力していたのは Preflight（リセットCSS）のみで、ユーティリティ（`.table` / `.filter`）はクラス未使用だった。既存CSSは Preflight 前提（見出しの余白0・ボタン背景透明・`svg{display:block}` 等）のため、`@tailwind` 指令を **同等の素のCSSリセット**（`src/index.css` 冒頭、MIT出典を明記）に置き換えた。ビルド成果物で `--tw-` 変数ゼロ、ブラウザで外観が従来どおりであることを確認。
- **`package-lock.json` の整合（npm を使わずに実施）**：lockfile v3 の `packages` を npm と同じ解決規則（各パッケージ位置から上位の `node_modules` を順に探索）でルートから辿り、到達不能になった **72エントリ**（tailwindcss・autoprefixer・postcss-* ・sucrase・chokidar・browserslist 系・Vite の任意 peer である jiti 等）を削除。185→113エントリ。`postcss` 本体は Vite の依存として残る。
  - 妥当性確認：同じスクリプトを変更前の lockfile に適用すると削除0件・未解決0件（＝誤削除しない）。変更後も未解決0件、lockfile の全エントリが `node_modules` に実在。ルートの依存一覧は npm と同じアルファベット順。
  - ローカル `node_modules` からも同じパッケージと壊れた `.bin` リンクを削除し、隠しlockfile `node_modules/.package-lock.json` は削除（npm が次回再生成）。
  - **未確認事項**：npm 本体による検証は未実施。npm が使える環境で **`npm ci`**（lockfile と package.json の不一致があれば失敗する）を一度実行して確認すること。差分が出た場合は `npm install --package-lock-only` の結果を正とする。

#### 2. 比較バーの一時プレビュー自動リセット
- `src/state/previewSelection.ts`（React非依存）を新設。選択は「選んだ時点の設計シグネチャ」（切り代＋各パーツの長さ・幅・枚数・木目）と組で保持し、シグネチャが変わると無効化して最新のおすすめ規格を表示。家具モードは展開後パーツから作るため、外寸・板厚・テンプレート・組み方・棚枚数の変更もすべて対象。
- パーツ名・IDの変更は配置結果に影響しないためリセットしない。
- 寸法を変えて元に戻しても旧選択が復活しないよう、無効になった選択は `App.tsx` で即時破棄。
- テスト `previewSelection.test.ts`（11件）：保持・寸法/枚数/木目/追加/削除/切り代変更でのリセット・名前変更では保持・家具入力7種の変更でリセット。ブラウザでも サブロク板を選択→幅801→おすすめ（300×1820）に戻る→幅800に戻しても旧選択は復活しない、を確認。

#### 3. 公開向け基本整備
- `index.html`：`<head>`/`<body>` を明示し、`meta description`、OGP（`og:title` / `og:description` / `og:type=website` / `og:locale=ja_JP`）、`theme-color`、`link rel=icon`（`public/favicon.svg`）を追加。ビルド後は `./favicon.svg` に解決されることを確認。
- 免責注記：`src/components/Disclaimer.tsx`（文言は 02_design.md セクション6）を画面フッター（`footer.site-footer`、印刷時は非表示）と `PrintCutSheet` 末尾に表示。印刷時は黒文字・改ページ回避。
- `public/_headers`：02_design.md セクション7の5ヘッダー（CSP含む、2スペースインデント）。`dist/` に同梱されることを確認。
- **CSP 動作確認**：`_headers` を読み込んでヘッダーを付与する簡易静的サーバーで `dist/` を配信し、ブラウザで CSP 違反（コンソールエラー）ゼロ・レイアウト正常を確認。インライン `style` 属性は不使用、Vite の本番 HTML もインラインスクリプトなし。
- `.gitignore` に `.claude/` を追記。

#### 4. npm audit
- **未確認**：作業環境に npm が無いため実行できなかった（npm 本体をネットから取得して実行することはしていない）。npm が使える環境または CI で `npm audit --audit-level=high` を実行すること。今回の削除で依存は 185→113 に減っており、監査対象は縮小している。

#### 設計書（02_design.md）へ反映すべき変更点
1. ディレクトリ構成に `src/state/previewSelection.ts`（＋テスト）と `src/components/Disclaimer.tsx` を追記。
2. セクション6 比較バー：リセット条件は「板取り結果に影響する設計内容（切り代・パーツ寸法/枚数/木目）の変化」。パーツ名の変更ではリセットしない。
3. セクション1／`index.css`：素のCSS冒頭に Preflight 相当のリセットを持つこと。
4. セクション8 完了条件の「リリース前仕上げ完了」は、`npm ci` / `npm audit` の確認を除き完了。

#### 未対応・申し送り
- `npm ci` / `npm audit` は未確認（上記）。
- 紙への印刷・スマホ実機は未確認（公開後の確認項目）。印刷用シートへの免責注記の表示はDOM上で確認済み。
- OGP 画像（`og:image`）と `og:url` は公開URL・画像未定のため未設定。

### 2026-12-08 | Antigravity → Claude Code（公開前仕上げ）
- **目的**：v1.0 リリース前の最終仕上げ（依存最小化・公開メタ情報・免責注記・セキュリティヘッダー・比較バー挙動修正）
- **参照ドキュメント**：`docs/02_design.md`（同期済み）、`docs/04_release_checklist.md`、`AGENTS.md`、`CLAUDE.md`
- **Antigravity 確認済み事項**：
  - `package-lock.json` のロック版と最新CVEを照合済み（`vite@6.4.6`, `vitest@3.2.7`, `rollup@4.70.0`, `esbuild@0.25.12`, `react@19.3.1` / `react-server-*` なし, `lucide-react@0.468.0`）。主要既知CVEはすべて修正済み／非該当。
  - `src/` および `index.html` の静的危険パターン検索（`dangerouslySetInnerHTML`, `eval`, `innerHTML`, `target="_blank"`, inline `style=` 等）は検出ゼロ。
- **依頼範囲**：タスクボード「Ready for Claude Code」の4項目を実施し、結果を本ファイルと `docs/04_release_checklist.md` に記録すること。

### 2026-12-08 | Claude Code：初版コードの分析・テスト拡充・改修
**確認コマンド**：`npx tsc --noEmit` / `npm run build` / `npm test` すべて成功（7ファイル・343件）。
※この端末のシェルには npm/node が PATH に無かったため、同梱 Node v24.22.1 で `tsc --noEmit`・`tsc --noEmit && vite build`・`vitest run`（package.json の scripts と同内容）を直接実行して確認した。

#### 設計整合性チェック（02_design.md との差分）
- 型・定数・ディレクトリ構成・家具3種の寸法式・ギロチン分割規則・16戦略の評価順・自動選択の優先順は、設計どおりに実装されていることを確認（パーツ寸法式・内寸・1段高さ式は全組合せで検証済み）。
- 設計どおりでない／設計に無い点：
  1. 500枚上限・自由入力モード共通の板厚欄・入力値の0.1 mm単位チェック・初心者向け説明（Codex追記）は設計書に未記載。→ **2026-12-08 `02_design.md` に反映済み**
  2. 定番規格の比較バーは `<details>` 内で既定は閉じている。→ **2026-12-08 折りたたみ維持＋設計変更時リセットとして `02_design.md` に反映済み**
  3. Tailwind は導入済みだが素のCSS（`index.css`）で記述。→ **2026-12-08 素のCSS採用＆未使用Tailwind削除方針を `02_design.md` に反映済み**
  4. 全規格配置不能時の先頭候補問題 → 修正済み・`02_design.md` 反映済み

#### 発見した問題と修正
| # | 問題 | 影響 | 修正 |
| --- | --- | --- | --- |
| 1 | 戦略間比較の `totalWasteAreaMm2` が mm² 浮動小数点の累積で、加算順により 1e-10 程度の差が出得る | 本来同点のはずがカット回数のタイブレークに到達しない | `guillotine.ts`：面積を 0.1mm² 整数で集計し、返却時のみ mm² に変換 |
| 2 | `UnplacedPart` に `...p` で `id`/`quantity` が混入 | 型外データ | 型どおりのフィールドのみ出力 |
| 3 | 全規格で配置不能な場合、候補先頭が「最小面積＝未配置最多」の規格 | 赤バナーに大量の未配置が出て誤誘導 | `autoSelect.ts`：比較関数 `compareCandidates` を公開し、未配置数の少ない順を第1キーに（配置可能=0なので既存の順序は不変） |
| 4 | 家具の境界判定（`H <= (n+2)t+20` 等）が mm の浮動小数点比較 | 小数板厚で境界の可否が揺れる恐れ | `templates.ts`：0.1 mm 整数で比較。棚枚数が不正なときは高さエラーを重ねて出さない |
| 5 | 家具モードで板厚範囲外のとき、App と deriveFurniture が同趣旨のエラーを2重表示 | UX | 入力チェックを `src/domain/validation.ts`（`collectPlanErrors`）へ移し、重複排除 |
| 6 | 数値欄が `value || ""` のため **切り代0 mm・棚0枚が空欄表示**。空欄は黙って0扱い | UX・誤計算の恐れ | `NumberField` に入力中文字列を保持し、0 は「0」と表示、空欄は NaN として入力エラーで停止 |
| 7 | 保存データの検証が1項目でも不正なら**全状態を初期化** | 空欄リロードで全設計が消える | `src/state/persistence.ts` に `parseSavedState` を新設し項目単位フォールバック |
| 8 | パーツ追加が `crypto.randomUUID()` 直呼び | LAN上 HTTP で例外停止 | `newPartId()` でフォールバック |

### 2026-12-08 | Codex → Claude Code・実機レビュー担当
- Step 1〜5 実装完了（初版21テスト・ビルド・Chrome確認・初心者向け用語説明追加）。

### 2026-12-07 | Antigravity → Codex
- 案件立ち上げ・企画書・ADR・設計書初版作成。
