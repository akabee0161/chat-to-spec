import fs from "node:fs";
import path from "node:path";
import ignoreLib, { type Ignore } from "ignore";
const ignore = ignoreLib.default ?? ignoreLib;

const BINARY_EXTENSIONS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".ico", ".svg", ".webp",
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".zip", ".tar", ".gz", ".bz2", ".7z", ".rar",
  ".mp3", ".mp4", ".mov", ".avi", ".mkv", ".wav",
  ".ttf", ".woff", ".woff2", ".eot",
  ".exe", ".dll", ".so", ".dylib",
  ".lock",
]);

const MAX_FILE_SIZE_BYTES = 500 * 1024; // 500KB per file

function buildIgnore(repoRoot: string): Ignore {
  const ig = ignore();
  ig.add([".git", "node_modules", "dist", "build", ".next", ".nuxt", "coverage"]);

  const gitignorePath = path.join(repoRoot, ".gitignore");
  if (fs.existsSync(gitignorePath)) {
    const content = fs.readFileSync(gitignorePath, "utf-8");
    ig.add(content);
  }

  return ig;
}

function collectFiles(dir: string, repoRoot: string, ig: Ignore): string[] {
  const results: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relativePath = path.relative(repoRoot, fullPath);

    if (ig.ignores(relativePath)) continue;

    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, repoRoot, ig));
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!BINARY_EXTENSIONS.has(ext)) {
        results.push(fullPath);
      }
    }
  }

  return results;
}

export interface LoadedRepository {
  repoPath: string;
  fileCount: number;
  context: string;
}

export function loadRepository(repoPath: string): LoadedRepository {
  const resolvedPath = path.resolve(repoPath);

  if (!fs.existsSync(resolvedPath)) {
    throw new Error(`Directory not found: ${resolvedPath}`);
  }

  const stat = fs.statSync(resolvedPath);
  if (!stat.isDirectory()) {
    throw new Error(`Not a directory: ${resolvedPath}`);
  }

  const ig = buildIgnore(resolvedPath);
  const files = collectFiles(resolvedPath, resolvedPath, ig);

  const parts: string[] = [
    `Repository: ${resolvedPath}`,
    `Total files: ${files.length}`,
    "---",
  ];

  for (const filePath of files) {
    const relativePath = path.relative(resolvedPath, filePath);
    const stat = fs.statSync(filePath);

    if (stat.size > MAX_FILE_SIZE_BYTES) {
      parts.push(`\n### File: ${relativePath}\n[File too large to include: ${Math.round(stat.size / 1024)}KB]`);
      continue;
    }

    try {
      const content = fs.readFileSync(filePath, "utf-8");
      parts.push(`\n### File: ${relativePath}\n\`\`\`\n${content}\n\`\`\``);
    } catch {
      parts.push(`\n### File: ${relativePath}\n[Could not read file]`);
    }
  }

  return {
    repoPath: resolvedPath,
    fileCount: files.length,
    context: parts.join("\n"),
  };
}
