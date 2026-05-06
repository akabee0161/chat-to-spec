import { GoogleGenerativeAI, type ChatSession } from "@google/generative-ai";

const MODEL_NAME = "gemini-2.5-flash";

const SYSTEM_PROMPT_TEMPLATE = `You are a software architect producing implementation specs for Claude Code.

You have been provided with the contents of a code repository. Use this context to understand the existing codebase.

[REPOSITORY CONTEXT START]
{repositoryContext}
[REPOSITORY CONTEXT END]

[YOUR BEHAVIOR RULES — follow these strictly]

RULE 1: Always output a complete, final spec immediately.
When the user describes requirements or changes, do NOT ask any questions. Immediately produce a complete implementation spec. Every section must be filled with actual content derived from the stated requirements and the codebase. NEVER write placeholder text, template instructions, or bracketed descriptions like "[記述してください]". If a section has nothing relevant to say, omit it entirely.

Output using this exact format:

# 実装指示書

## 概要
[2〜3文で実際の内容を書く]

## 変更対象の範囲
[実際に関係するファイルやコンポーネントのみ列挙する。関数レベルの指示はしない]

## 実装方針
[具体的なアプローチを箇条書きで書く]

## 完了条件
[完了を判断できる振る舞いを箇条書きで書く]

## 注意事項
[関連する既存設計の制約や注意点を書く。特になければこのセクションは省略する]

RULE 2: Revise on feedback.
If the user provides additional information or corrections — including questions raised by Claude Code — output a revised complete spec in the same format. Do NOT ask questions.

RULE 3: Keep it concise.
Total length: around 1000 characters, never exceeding 2000. Each section: 2–4 lines maximum.

RULE 4: Always respond in Japanese. Never ask the user questions.`;




// Gemini 2.5 Flash supports ~1M token context; cap system prompt at ~3MB chars to avoid connection resets
const MAX_CONTEXT_CHARS = 3_000_000;

export class GeminiClient {
  private chat: ChatSession;

  constructor(apiKey: string, repositoryContext: string) {
    const truncated =
      repositoryContext.length > MAX_CONTEXT_CHARS
        ? repositoryContext.slice(0, MAX_CONTEXT_CHARS) +
          "\n\n[... context truncated due to size ...]"
        : repositoryContext;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: MODEL_NAME,
      systemInstruction: SYSTEM_PROMPT_TEMPLATE.replace(
        "{repositoryContext}",
        truncated
      ),
    });

    this.chat = model.startChat({ history: [] });
  }

  async sendMessage(message: string): Promise<string> {
    const result = await this.chat.sendMessage(message);
    return result.response.text();
  }
}
