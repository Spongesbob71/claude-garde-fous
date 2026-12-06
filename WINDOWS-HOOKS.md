# Claude Code hooks on Windows: why they fail and how to fix them

Notes from testing Claude Code **2.1.337** hooks on **Windows 11** (December 2026). If one of these messages brought you here, read on.

```
PreToolUse:PowerShell hook error: [node "$CLAUDE_PROJECT_DIR/.claude/hooks/x.js"]: failed; blocking because Git Bash wasn't found, so only exit code 0 or 2 counts as this hook's verdict.
```
```
Error: Cannot find module 'C:\.claude\hooks\x.js'
```

## Problem 1: `$CLAUDE_PROJECT_DIR` is not expanded

The common pattern

```json
{ "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/x.js\"" }
```

relies on a POSIX shell to expand `$CLAUDE_PROJECT_DIR`. When Claude Code can't find Git Bash, the variable stays empty,
Node looks for `C:\.claude\hooks\x.js`, and the hook crashes. Depending on settings the result is *every tool call blocked*,
or *the guard silently doing nothing*.

**Fix:** use the `command` + `args` form (no shell involved) and set `onFailure` explicitly:

```json
{ "type": "command", "command": "node", "args": [".claude/hooks/x.js"], "onFailure": "block" }
```

## Problem 2: a relative path breaks after `cd`

With `"args": [".claude/hooks/x.js"]`, the path is resolved from the *current* directory. As soon as Claude runs
`Set-Location sub/dir`, the next hook call fails with `Cannot find module '...\sub\dir\.claude\hooks\x.js'`.

**Fix:** let Node resolve the script. The `CLAUDE_PROJECT_DIR` **environment variable** *is* set for hooks; only the
shell expansion was missing. A one-line loader reads it (and falls back to walking up the tree):

```json
{
  "type": "command",
  "command": "node",
  "args": ["-e", "const p=require('path'),f=require('fs');let d=process.env.CLAUDE_PROJECT_DIR||process.cwd();for(;;){const c=p.join(d,'.claude','hooks',process.argv[1]);if(f.existsSync(c)){require(c);break}const u=p.dirname(d);if(u===d){console.error('Hook not found: '+process.argv[1]);process.exit(2)}d=u}", "x.js"],
  "onFailure": "block"
}
```

## Problem 3: your `Bash` matcher never fires

On Windows, Claude Code frequently runs shell commands through its **`PowerShell` tool**. A guard registered with
`"matcher": "Bash"` will not see `git reset --hard` or `Get-Content .env` when they go through PowerShell.

**Fix:** match both: `"matcher": "Bash|PowerShell"`, and make your patterns cover PowerShell/cmd equivalents
(`Remove-Item -Recurse`, `rd /s /q`, `iwr ... | iex`, `Get-ChildItem env:`).

## Verified behaviour

With the fixes above (as shipped in this repo), in a throwaway git repo on Windows 11 / Claude Code 2.1.337:

| Call (PowerShell tool) | Result |
|---|---|
| `git status` | allowed, logged |
| `Set-Location sous/dossier` then `Get-Location` | allowed (hooks still found) |
| `git reset --hard` | **blocked** with an explanation; uncommitted changes intact |
| `Get-Content .env` / `Get-Content ../../.env` | **blocked** |

## Use it

This repository ships these hooks ready to copy: [README](./README.md). A complete French kit (skills, subagents,
`CLAUDE.md` templates, detailed guide) is available at https://ko-fi.com/s/74261c1ee9.

*Written with AI assistance (Claude) and verified with the tests described above. Not affiliated with Anthropic.*
