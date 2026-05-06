import readline from "node:readline";
import fs from "node:fs";
import path from "node:path";
import pc from "picocolors";
import { GeminiClient } from "./gemini.js";

const EXPORT_COMMAND = "/export";
const HELP_COMMAND = "/help";
const QUIT_COMMAND = "/quit";

const COMMANDS = [EXPORT_COMMAND, HELP_COMMAND, QUIT_COMMAND];

function printHelp(): void {
  console.log(pc.cyan("\nAvailable commands:"));
  console.log(`  ${pc.bold(EXPORT_COMMAND)}  — Save the latest spec to claude_code_plan.md`);
  console.log(`  ${pc.bold(HELP_COMMAND)}    — Show this help message`);
  console.log(`  ${pc.bold(QUIT_COMMAND)}    — Exit without saving`);
  console.log();
}

function printWelcome(repoPath: string, fileCount: number): void {
  console.log(pc.bold(pc.cyan("\n╔══════════════════════════════════════╗")));
  console.log(pc.bold(pc.cyan("║          chat-to-spec  v1.0          ║")));
  console.log(pc.bold(pc.cyan("╚══════════════════════════════════════╝")));
  console.log();
  console.log(`${pc.green("✓")} Loaded repository: ${pc.bold(repoPath)}`);
  console.log(`${pc.green("✓")} Files indexed: ${pc.bold(String(fileCount))}`);
  console.log(`${pc.green("✓")} Model: ${pc.bold("gemini-2.5-flash")}`);
  console.log();
  console.log(pc.dim("ワークフロー:"));
  console.log(pc.dim("  1. 実装したい内容を入力 → 実装指示書を即出力"));
  console.log(pc.dim("  2. 指示書を Claude Code に渡し、不明点を出力させる"));
  console.log(pc.dim("  3. Claude の不明点をここに貼り付ける → 指示書が改訂される"));
  console.log(pc.dim("  4. /export で最新の指示書をファイルに保存"));
  console.log(pc.dim(`\nコマンド一覧は ${HELP_COMMAND} で確認できます。`));
  console.log();
}

async function saveExport(content: string): Promise<string> {
  const outputPath = path.resolve(process.cwd(), "claude_code_plan.md");
  fs.writeFileSync(outputPath, content, "utf-8");
  return outputPath;
}

export async function startRepl(
  client: GeminiClient,
  repoPath: string,
  fileCount: number
): Promise<void> {
  printWelcome(repoPath, fileCount);

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
    historySize: 0,
  });

  const prompt = (): Promise<string> =>
    new Promise((resolve) => {
      rl.question(pc.bold(pc.blue("You: ")), resolve);
    });

  let lastResponse: string | null = null;

  while (true) {
    let input: string;
    try {
      input = (await prompt()).trim();
    } catch {
      // EOF (Ctrl+D)
      console.log();
      break;
    }

    if (!input) continue;

    if (input === QUIT_COMMAND) {
      console.log(pc.yellow("\nExiting without saving. Goodbye!\n"));
      break;
    }

    if (input === HELP_COMMAND) {
      printHelp();
      continue;
    }

    if (input === EXPORT_COMMAND) {
      if (!lastResponse) {
        console.log(pc.yellow("\nまだ指示書が生成されていません。先に要件を入力してください。\n"));
        continue;
      }
      try {
        const outputPath = await saveExport(lastResponse);
        console.log(pc.green(`\n✓ 指示書を保存しました: ${pc.bold(outputPath)}`));
        console.log(pc.dim("このファイルを Claude Code に渡してください。Goodbye!\n"));
        break;
      } catch (err) {
        console.error(pc.red(`\nError saving: ${err instanceof Error ? err.message : String(err)}\n`));
        continue;
      }
    }

    if (COMMANDS.includes(input)) continue;

    // Regular chat message
    process.stdout.write(pc.bold(pc.magenta("\nGemini: ")));
    try {
      const response = await client.sendMessage(input);
      console.log(response);
      console.log();
      lastResponse = response;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const cause = err instanceof Error && (err as NodeJS.ErrnoException).cause;
      console.error(pc.red(`\nAPI Error: ${msg}`));
      if (cause) console.error(pc.dim(`Cause: ${cause}`));
      console.error();
    }
  }

  rl.close();
}
