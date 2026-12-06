#!/usr/bin/env node
// journal-commandes.js — Hook PostToolUse (outil Bash) pour Claude Code.
// Ajoute chaque commande exécutée par Claude à .claude/journal-commandes.log
// (date ISO, dossier, commande). Trace d'audit simple ; n'échoue jamais.
'use strict';
const fs = require('fs');
const path = require('path');
try {
  const e = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  const cmd = e.tool_input && e.tool_input.command;
  if (cmd) {
    const racine = process.env.CLAUDE_PROJECT_DIR || e.cwd || process.cwd();
    const ligne = `${new Date().toISOString()}\t${e.cwd || ''}\t${cmd.replace(/\s*\n\s*/g, ' ⏎ ')}\n`;
    fs.appendFileSync(path.join(racine, '.claude', 'journal-commandes.log'), ligne);
  }
} catch { /* le journal ne doit jamais bloquer Claude */ }
process.exit(0);
