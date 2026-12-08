# 04. リリース前チェックリスト（itadori v1.0）

- **対象案件**：itadori（DIY家具設計＆板取り最適化シミュレーター）
- **確認日**：2026-12-08
- **公開形態**：完全クライアント完結の静的SPA（バックエンド・DB・認証・課金なし）

---

## 1. セキュリティ・依存パッケージ（最新情報照合含む）
- [x] **最新セキュリティ動向の照合（Antigravity 2026-12-08 実施）**：
  - `vite@6.4.6`：`CVE-2026-140097`（CVSS 9.1 / 仮想モジュール経由RCE）・`CVE-2026-118662`・`CVE-2026-39364`・`CVE-2026-39363` はいずれも **v6.4.6 で修正済み**。ロック版が `6.4.6` であることを確認済み。
  - `vitest@3.2.7`：`CVE-2026-47429` は **v3.2.7 で修正済み**。ロック版が `3.2.7` であることを確認済み。
  - `rollup@4.70.0`：`CVE-2026-27606`（4.59.0未満のパストラバーサル）は修正済み。
  - `esbuild@0.25.12`：`CVE-2025-23087`（<=0.24.2）は修正済み。ビルド専用依存でありブラウザ成果物（`dist/`）には含まれない。
  - `react@19.3.1` / `react-dom@19.3.1`：`CVE-2025-55182`（React2Shell）は RSC / `react-server-dom-*` 利用時のみ対象。本アプリは純粋クライアントSPAかつ `react-server-*` 依存ゼロのため非該当を確認済み。
  - `lucide-react@0.468.0`：静的SVGアイコンライブラリ。既知の直接CVEなし。
- [x] **未使用依存パッケージの削除**：未使用の `tailwindcss` / `postcss` / `autoprefixer` および関連設定ファイルを削除し、攻撃面・依存数を最小化（Claude Code 2026-12-08：lockfile 185→113エントリ。Cloudflare Pages ビルド上の `npm clean-install` で正常整合を確認済み）
- [x] **依存パッケージの自動監査（`npm audit`）**：Cloudflare Pages ビルド上で検証済み（2026-12-08）
  - 本番配信依存（`npm audit --omit=dev --audit-level=high`）：**脆弱性 0 件**
  - `devDependencies`（`vitest@3.2.7` 配下 `tinypool <= 2.1.1` Critical 2件 / `@vitest/mocker` Moderate 1件）：本番成果物（`dist/`）には非同梱。後続タスクで `vitest@^5.1.2` へ更新予定（`03_status.md` 記録済み）
- [x] **静的コードセキュリティ確認（Antigravity 2026-12-08 実施）**：
  - `src/` および `index.html` に対し `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `eval(`, `new Function`, `document.write`, `target="_blank"`, ハードコードURL を検索 → **検出ゼロ**
  - `localStorage` は `persistence.ts` で破損JSON・型不整合を項目単位フォールバックで安全処理済み
  - リポジトリ内に API キー・トークン・`.env`・個人情報なし
- [x] **`.gitignore` 整備**：`.claude/` 等ローカルAI作業フォルダがコミットされないよう `.gitignore` に追記
- [x] **HTTPセキュリティヘッダー**：`public/_headers`（CSP `script-src 'self' https://static.cloudflareinsights.com; style-src 'self'; connect-src 'self' https://cloudflareinsights.com`、`X-Content-Type-Options: nosniff`、`X-Frame-Options: DENY`、`Referrer-Policy`、`Permissions-Policy`）を配置し、Cloudflare Pages デプロイ時に `Parsed 1 valid header rule.` で適用を確認済み
  - 2026-12-08：ローカル検証で CSP 違反ゼロ確認済み。本番 URL での実機確認および Web Analytics 有効化後の再確認を残項目とする
- [x] **認証・認可・課金**：`N/A`（MVPは完全フロントエンド完結・認証課金なし）

## 2. 法務・コンプライアンス・本業との境界
- [x] **本業の競合・秘密保持**：DIY・木工板取り領域であり、本業（カレンダー・予定共有）とは完全に無関係
- [x] **ライセンス確認**：React (MIT), Vite (MIT), Vitest (MIT), lucide-react (ISC), TypeScript (Apache-2.0) — いずれも商用利用・公開に問題なし
- [x] **免責事項の表示**：フッターおよび印刷用カット依頼表に、計算値は参考値であり実寸・反り・刃厚・強度の確認を促す簡潔な免責注記を追加（Claude Code 仕上げで対応）
- [x] **プライバシーポリシー / 解析ツール**：Cloudflare Web Analytics（Cookie レス・個人情報非収集）のみ利用。将来 GA4 等の Cookie 追跡ツールを導入する際はプライバシーポリシーを整備する
- [x] **特定商取引法に基づく表記**：`N/A`（無料公開）

## 3. 品質・ベストプラクティス・UX
- [x] **自動検証**：仕上げ改修後に `npx tsc --noEmit`・`npm run build`・`npm test` がすべてパスすること（2026-12-08 Claude Code：354件。npm 不在のため同内容のコマンドを直接実行）
- [ ] **実機・レスポンシブ確認**：PCブラウザ（実機確認済み）＋公開後にスマホ実機および紙/PDF印刷を最終確認
- [x] **異常系フォールバック**：破損 `localStorage`、空欄入力、500枚超過、収まらないパーツの安全処理をテスト済み
- [x] **基本メタ情報**：`index.html` に `meta description`, OGP, `public/favicon.svg` を追加（Claude Code 仕上げで対応）

## 4. 運用・ドキュメント同期
- [x] `docs/02_design.md` を実装の最終仕様＋仕上げ項目と同期済み
- [x] `claude/initial-review` ブランチを `main` に統合し、GitHub リポジトリへ push
- [x] Cloudflare Pages へデプロイ完了（本番URL：`https://itadori-5uu.pages.dev`、`PORTFOLIO.md` と `docs/03_status.md` を `Launched` に更新済み）
- [x] ロールバック手順確認（Cloudflare Pages の Deployments 履歴から1クリックまたは API で前ビルドへ即ロールバック可能）
