import "dotenv/config";
import pc from "picocolors";
import { loadRepository } from "./fileLoader.js";
import { GeminiClient } from "./gemini.js";
import { startRepl } from "./repl.js";

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    console.error(pc.red("Error: GEMINI_API_KEY is not set."));
    console.error(pc.dim("Create a .env file with: GEMINI_API_KEY=your_key_here"));
    process.exit(1);
  }
  return key;
}

function getRepoPath(): string {
  const arg = process.argv[2];
  if (!arg) {
    console.error(pc.red("Error: No repository path specified."));
    console.error(pc.dim("Usage: npm run start -- <path-to-repo>"));
    console.error(pc.dim("       npx chat-to-spec <path-to-repo>"));
    process.exit(1);
  }
  return arg;
}

async function main(): Promise<void> {
  const apiKey = getApiKey();
  const repoPath = getRepoPath();

  console.log(pc.dim(`\nLoading repository: ${repoPath} ...`));

  let repo;
  try {
    repo = loadRepository(repoPath);
  } catch (err) {
    console.error(pc.red(`Error: ${err instanceof Error ? err.message : String(err)}`));
    process.exit(1);
  }

  const client = new GeminiClient(apiKey, repo.context);
  await startRepl(client, repo.repoPath, repo.fileCount);
}

main().catch((err) => {
  console.error(pc.red(`Fatal error: ${err instanceof Error ? err.message : String(err)}`));
  process.exit(1);
});
