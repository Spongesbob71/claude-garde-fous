#!/usr/bin/env node
// formater-apres-edition.js — Hook PostToolUse (Edit|Write|MultiEdit) pour Claude Code.
// Formate le fichier que Claude vient de modifier avec l'outil DÉJÀ installé dans le projet :
//   JS/TS/JSON/CSS/HTML/MD/YAML → Prettier (node_modules/.bin), Python → ruff ou black,
//   Go → gofmt, Rust → rustfmt. Rien n'est installé ni téléchargé. N'échoue jamais.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function existe(cmd) {
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { stdio: 'ignore' });
  return r.status === 0;
}
function lancer(cmd, args) {
  spawnSync(cmd, args, { stdio: 'ignore', timeout: 20000, shell: process.platform === 'win32' });
}

try {
  const e = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  const fichier = e.tool_input && e.tool_input.file_path;
  if (!fichier || !fs.existsSync(fichier)) process.exit(0);
  const racine = process.env.CLAUDE_PROJECT_DIR || e.cwd || process.cwd();
  const ext = path.extname(fichier).toLowerCase();
  const prettier = path.join(racine, 'node_modules', '.bin', process.platform === 'win32' ? 'prettier.cmd' : 'prettier');

  if (['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.json', '.css', '.scss', '.html', '.md', '.yml', '.yaml', '.vue', '.svelte'].includes(ext)) {
    if (fs.existsSync(prettier)) lancer(prettier, ['--write', '--log-level', 'silent', fichier]);
  } else if (ext === '.py') {
    if (existe('ruff')) lancer('ruff', ['format', '--quiet', fichier]);
    else if (existe('black')) lancer('black', ['--quiet', fichier]);
  } else if (ext === '.go' && existe('gofmt')) {
    lancer('gofmt', ['-w', fichier]);
  } else if (ext === '.rs' && existe('rustfmt')) {
    lancer('rustfmt', [fichier]);
  }
} catch { /* ne jamais bloquer */ }
process.exit(0);
