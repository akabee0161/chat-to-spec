# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

`chat-to-spec` は、リポジトリを読み込んで Gemini と対話しながら実装指示書を生成する CLI ツール。生成した指示書を Claude Code に渡すことで、コーディング前の仕様策定を効率化する。

## ビルド・実行コマンド

```bash
npm run start -- <リポジトリパス>   # tsx で直接実行（開発用）
npm run build                        # TypeScript → dist/ にコンパイル
npm run typecheck                    # 型チェックのみ（emit なし）
npm run dev                          # tsx watch（ファイル変更で自動再起動）
node dist/index.js <パス>            # ビルド後の実行
```

テストスイートは存在しない（意図的）。変更後は `npm run typecheck` を実行して型エラーがないことを確認すること。

## TypeScript ESM インポート規約

`tsconfig.json` の `"module": "NodeNext"` と `package.json` の `"type": "module"` により、**ローカルファイルのインポートには必ず `.js` 拡張子が必要**。ソースは `.ts` でも拡張子は `.js` と書く。

```typescript
// 正しい
import { GeminiClient } from "./gemini.js";

// NG（ランタイムエラーになる）
import { GeminiClient } from "./gemini";
```

## Gemini システムプロンプトの設計制約（src/gemini.ts）

`SYSTEM_PROMPT_TEMPLATE` を編集する際は以下を守ること：

- **`---` を区切り文字に使わない** — Gemini API がターン区切りとして誤解釈し、後続のプロンプトにシステム指示の内容が混入する不具合が発生する。`[TAG START]` / `[TAG END]` 形式を使うこと。
- **プレースホルダーテキストを入れない** — `[記述してください]` のような説明文を書くと Gemini がそのままテンプレートとして出力する。指示は命令文のみで書くこと。
- **Gemini に質問させない** — プロンプトの最終ルールに "Never ask the user questions." を維持すること。

## 環境変数

`.env` ファイルに以下が必要：

```
GEMINI_API_KEY=<Google AI Studio で取得したキー>
```

起動時に不在であれば即エラー終了する（`src/index.ts` で検証済み）。

## アーキテクチャメモ

- `src/fileLoader.ts` のコンテキスト上限は `MAX_CONTEXT_CHARS = 3_000_000`（約 3MB 文字）。巨大リポジトリは末尾が無言でトリミングされる。
- `readline` の `historySize: 0` は意図的。過去の入力が次のプロンプトに初期表示される問題への対処。
- Gemini の応答は `lastResponse` として REPL に保持し、`/export` はその内容をファイルに書き出すだけ（追加の API 呼び出しなし）。
