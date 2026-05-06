# chat-to-spec

A CLI tool to create implementation plans via LLM chat before coding. Load a repository, discuss requirements with Gemini, and export a structured plan for Claude Code.

## Setup

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env
# Edit .env and add your Gemini API key
```

Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

## Usage

```bash
# Point at a repository you want to implement features for
npm run start -- ../my-project

# Or after building:
npm run build
node dist/index.js ../my-project
```

## Commands

| Command   | Description                                           |
|-----------|-------------------------------------------------------|
| `/export` | Generate and save implementation plan to `claude_code_plan.md` |
| `/help`   | Show available commands                               |
| `/quit`   | Exit without saving                                   |

## Workflow

1. Run `chat-to-spec` pointing at your target repository
2. Describe the feature you want to implement
3. Chat with Gemini to refine the specification
4. Type `/export` when ready — saves `claude_code_plan.md`
5. Pass `claude_code_plan.md` to Claude Code as your implementation prompt

## Environment Variables

| Variable         | Required | Description         |
|------------------|----------|---------------------|
| `GEMINI_API_KEY` | Yes      | Google Gemini API key |
