# claude-garde-fous — safety hooks for Claude Code that actually work on Windows

Drop-in `.claude/` hooks that **block destructive commands** and **protect your secrets** before Claude Code runs them,
plus an audit log and auto-formatting. Zero dependencies (plain Node.js 18+). MIT.

> **Tested end-to-end with Claude Code 2.1.337 on Windows 11 (PowerShell tool)** + 62 automated tests (`node tests/tester-hooks.js`).
> Independent project, not affiliated with Anthropic. Written with AI assistance (Claude), then tested for real.

## Why another hooks repo?

While testing on Windows I hit two problems that silently break many hook setups:

1. **Claude Code often runs commands through its `PowerShell` tool on Windows**, not `Bash`.
   A hook registered with `"matcher": "Bash"` never sees `git reset --hard` when it goes through PowerShell.
2. **`"command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/x.js\""` is not expanded when Git Bash isn't found.**
   Node looks for `C:\.claude\hooks\x.js`, the hook crashes, and depending on config *everything is blocked* or *nothing is protected*.
   A plain relative path also breaks as soon as Claude `cd`s into a subfolder.

This repo uses the portable `"command": "node"` + `"args"` form, a one-line loader that resolves hooks from the
`CLAUDE_PROJECT_DIR` **environment variable** (read by Node, not the shell) or by walking up the tree,
matchers on `Bash|PowerShell`, and `"onFailure": "block"` on safety hooks — so it fails closed.

Full write-up with the exact error messages and verified results: **[WINDOWS-HOOKS.md](./WINDOWS-HOOKS.md)**.

## What it does

| Hook | Event | Effect |
|---|---|---|
| `garde-commandes.js` | PreToolUse `Bash\|PowerShell` | Blocks `rm -rf / ~ . *`, `git push --force`, `git reset --hard`, `git clean -f`, `curl \| sh`, `iwr \| iex`, `sudo`, `chmod 777`, `DROP DATABASE`, `Remove-Item -Recurse C:\`, `rd /s /q`, `npm publish`, shutdown… and tells Claude why. |
| `garde-secrets.js` | PreToolUse (file tools + shells) | Blocks reading/writing/grepping/printing `.env*`, `*.pem`, `*.key`, `id_rsa`, `~/.ssh`, `~/.aws`, `.npmrc`, `credentials.json`, `printenv`. Allows `.env.example`. |
| `journal-commandes.js` | PostToolUse | Appends every executed command to `.claude/journal-commandes.log`. |
| `formater-apres-edition.js` | PostToolUse `Edit\|Write` | Formats the edited file with tools *already installed* (local Prettier, ruff/black, gofmt, rustfmt). |

Messages are in French (Claude understands them fine; edit the strings if you prefer English).

## Install

> **Note (6 Dec 2026):** `.claude/settings.json` (the file that registers the hooks) is being added to this repo shortly. Until then, the hook scripts and tests are here but are not wired up automatically.

```bash
# from your project root
git clone https://github.com/Spongesbob71/claude-garde-fous /tmp/cgf
cp -r /tmp/cgf/.claude ./            # merge by hand if you already have .claude/settings.json
node /tmp/cgf/tests/tester-hooks.js  # → 62/62
```
Then in Claude Code run `/hooks` to check they're loaded, and ask it to run `git reset --hard`: it should be blocked.

## Limits

Regex-based guards reduce common accidents; they are not a sandbox. Obfuscated commands can slip through.
Keep backups, version control, and an appropriate permission mode.

## Full kit (English + French)

The **complete kit** (English and French editions in one ZIP) adds 3 skills (code review, test writing, commit messages), 2 subagents (reviewer, tester),
4 `CLAUDE.md` templates (generic, TypeScript web, Python, Node API) and a detailed guide (customization, Windows pitfalls, troubleshooting):
**https://ko-fi.com/s/74261c1ee9** — buying it also supports this repo.

---

## 🇫🇷 En français

Hooks de sécurité prêts à l'emploi pour Claude Code : ils bloquent les commandes destructrices, protègent vos secrets,
journalisent les commandes et formatent le code. **Testés de bout en bout sous Windows (outil PowerShell)**, là où beaucoup
de configurations échouent silencieusement (voir « Why another hooks repo? » ci-dessus). Installation : copiez `.claude/`
à la racine de votre projet, puis `node tests/tester-hooks.js`.

Le **kit complet** (éditions française et anglaise : skills, sous-agents, modèles CLAUDE.md, guide détaillé) : **https://ko-fi.com/s/74261c1ee9**
