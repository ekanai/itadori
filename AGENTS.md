# AGENTS.md（itadori 案件固有ルール）

ワークスペース共通ルール（`../../AGENTS.md`）を前提とし、`itadori` 固有の規約を定義します。

## プロジェクト概要
- 企画書：`docs/01_concept.md`
- 設計書：`docs/02_design.md`（作成予定）
- 進捗・引き継ぎ：`docs/03_status.md`

## 技術スタック（予定）
- TypeScript + React + Vite + Tailwind CSS
- テスト：Vitest（純粋ロジック層の単体テストを重視）
- 形態：フロントエンド完結の静的Webアプリ（バックエンドなし）

## 開発コマンド（初期化後に確定）
- 依存関係インストール：`npm install`
- 開発サーバー起動：`npm run dev`
- ビルド：`npm run build`
- 型チェック：`npx tsc --noEmit`
- テスト実行：`npm test`

## コーディング規約・設計原則
- **計算ロジックとUIの完全分離**：家具パーツ展開計算・2Dギロチンカット最適化アルゴリズムは React に依存しない純粋な TypeScript モジュール（`src/domain/` 等）として実装する。
- **単位の統一**：内部計算はすべてミリメートル（`mm`）で扱い、浮動小数点誤差を避ける（必要に応じて 0.1mm 単位の整数化や明示的な丸め処理を行う）。
- 設計書 `docs/02_design.md` に定義された型・ディレクトリ構造を優先し、変更が必要な場合は `docs/03_status.md` に理由を残す。
