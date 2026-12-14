# AGENTS.md（itadori 案件固有ルール）

ワークスペース共通ルール（`../../AGENTS.md`）を前提とし、`itadori` 固有の規約を定義します。

## プロジェクト概要
- 企画書：`docs/01_concept.md`
- 設計書：`docs/02_design.md`
- 進捗・引き継ぎ：`docs/03_status.md`

## 技術スタック
- TypeScript + React + Vite + 素の CSS（Tailwind は削除済み）
- テスト：Vitest（純粋ロジック層の単体テストを重視）
- 形態：フロントエンド完結の静的Webアプリ（Cloudflare Pages・バックエンドなし）

## 開発環境・コマンド（Apple `container` 標準）
ホスト Mac へ Node/npm 等を直接インストールせず、`../../AGENTS.md` セクション 6 に従い **Apple `container` CLI** 内で実行する（本案件ディレクトリのみマウント・`--rm`・依存ボリューム分離）。

- コンテナイメージ：`node:22-slim`
- 依存ボリューム名：`itadori-node-modules`
- 作業開始時チェック：`container system status` / `container --version` を確認し、ベースイメージを適宜更新（`container image pull node:22-slim`）。本体更新が必要な場合はユーザーへ `container system stop && /usr/local/bin/update-container.sh && container system start` を依頼する。
- 実行プレフィックス例（`projects/itadori` ルートで実行）：
  ```bash
  container run --rm \
    --volume "$PWD:/app" \
    --volume "itadori-node-modules:/app/node_modules" \
    --workdir /app \
    node:22-slim \
    <command>
  ```
- 依存関係インストール：`npm ci --ignore-scripts`
- 開発サーバー起動：`--publish 5173:5173` を付与して `npm run dev -- --host 0.0.0.0`
- ビルド：`npm run build`
- 型チェック：`npx tsc --noEmit`
- テスト実行：`npm test`
- 脆弱性監査：`npm audit --audit-level=high`

## Git・ブランチ運用
- 実装・改修は `main` から作業ブランチ（または `git worktree`）を切って進める。
- `main` マージ・動作確認後は、完了担当エージェントが作業ブランチ（ローカル `-d`・リモート）とワークツリーを削除し、`docs/03_status.md` に記録する（`../../AGENTS.md` セクション 5 参照）。

## コーディング規約・設計原則
- **計算ロジックとUIの完全分離**：家具パーツ展開計算・2Dギロチンカット最適化アルゴリズムは React に依存しない純粋な TypeScript モジュール（`src/domain/` 等）として実装する。
- **単位の統一**：内部計算はすべてミリメートル（`mm`）で扱い、浮動小数点誤差を避ける（必要に応じて 0.1mm 単位の整数化や明示的な丸め処理を行う）。
- 設計書 `docs/02_design.md` に定義された型・ディレクトリ構造を優先し、変更が必要な場合は `docs/03_status.md` に理由を残す。
