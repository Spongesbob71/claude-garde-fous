#!/usr/bin/env node
// garde-commandes.js — Hook PreToolUse (outil Bash) pour Claude Code.
// Bloque les commandes shell destructrices ou risquées AVANT leur exécution.
// Code de sortie 2 = commande refusée ; le message (stderr) est renvoyé à Claude,
// qui peut alors proposer une alternative plus sûre.
// Zéro dépendance. Fonctionne sous Windows, macOS et Linux (Node 18+).
'use strict';

// rm -rf sur une cible dangereuse : analysé argument par argument (plus fiable qu'une regex).
const CIBLES_RM = new Set(['/', '/*', '~', '~/', '~/*', '$HOME', '$HOME/', '"$HOME"', '*', '.', './', '..', '../', '.*', './*', '../*']);
function rmDangereux(cmd) {
  for (const m of cmd.matchAll(/(?:^|[;&|(]\s*|\s)rm\s+([^;&|)]*)/g)) {
    const args = m[1].trim().split(/\s+/);
    const opts = args.filter((a) => a.startsWith('-')).join(' ');
    const recursif = /(^|\s)-[a-zA-Z]*[rR]|--recursive/.test(opts);
    const force = /(^|\s)-[a-zA-Z]*f|--force/.test(opts);
    if (recursif && force && args.some((a) => !a.startsWith('-') && CIBLES_RM.has(a))) return true;
  }
  return false;
}

// Chaque règle : [expression régulière ou fonction, explication affichée à Claude].
// Ajoutez, retirez ou commentez des lignes selon votre projet.
const REGLES = [
  [rmDangereux, 'suppression récursive forcée de la racine, du dossier personnel, du dossier courant/parent ou d\'un joker'],
  [/\brm\s+-[a-zA-Z]*\s+--no-preserve-root\b/, 'rm avec --no-preserve-root'],
  [/\bgit\s+push\b[^;&|]*\s(--force(?!-with-lease)|-f)\b/, 'git push --force (utilisez --force-with-lease, et jamais sur main/master)'],
  [/\bgit\s+push\b[^;&|]*--force-with-lease[^;&|]*\b(main|master)\b/, 'réécriture forcée de main/master'],
  [/\bgit\s+reset\s+--hard\b/, 'git reset --hard efface le travail non commité'],
  [/\bgit\s+clean\s+-[a-zA-Z]*f/, 'git clean -f supprime définitivement les fichiers non suivis'],
  [/\bgit\s+checkout\s+--\s+\.(\s|$)|\bgit\s+restore\s+(--worktree\s+)?\.(\s|$)/, 'annulation de toutes les modifications locales'],
  [/\b(curl|wget|iwr|Invoke-WebRequest)\b[^|]*\|\s*(sudo\s+)?(ba|z|da)?sh\b|\b(curl|wget|iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^|]*\|\s*(python3?|node|iex|Invoke-Expression)\b/i,
    'exécution directe d\'un script téléchargé (téléchargez-le, relisez-le, puis exécutez-le)'],
  [/\bmkfs(\.\w+)?\b|\bdd\s+[^;&|]*\bof=\/dev\//, 'écriture brute sur un disque'],
  [/\bchmod\s+(-R\s+)?0?777\b/, 'chmod 777 rend les fichiers modifiables par tous'],
  [/(^|[;&|(]\s*|\$\(\s*)(sudo|doas|runas)\s/i, 'élévation de privilèges'],
  [/:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/, 'fork bomb'],
  [/\b(DROP\s+(DATABASE|SCHEMA|TABLE)|TRUNCATE\s+TABLE)\b/i, 'suppression de données SQL'],
  [/\bRemove-Item\b[^;|]*-Recurse[^;|]*\s([A-Za-z]:\\?|~|\$env:USERPROFILE|\$HOME)(\s|$)/i, 'Remove-Item -Recurse sur un lecteur ou le dossier personnel'],
  [/\b(format|diskpart)\s+[a-z]:/i, 'formatage de disque'],
  [/\b(del|erase)\s+[^;&|]*\/s\b[^;&|]*\/q\b|\brd\s+\/s\s+\/q\s+[A-Za-z]:\\?(\s|$)/i, 'suppression récursive silencieuse (cmd.exe)'],
  [/\bnpm\s+publish\b|\b(twine|poetry)\s+publish\b|\bcargo\s+publish\b/, 'publication d\'un paquet sur un registre public'],
  [/\b(shutdown|reboot|halt)\b(\s|$)|\bStop-Computer\b|\bRestart-Computer\b/i, 'arrêt ou redémarrage de la machine'],
];

function lireEntree() {
  try { return JSON.parse(require('fs').readFileSync(0, 'utf8') || '{}'); }
  catch { return {}; }
}

const entree = lireEntree();
const commande = (entree.tool_input && entree.tool_input.command) || '';
if (!commande) process.exit(0);

for (const [motif, raison] of REGLES) {
  if (typeof motif === 'function' ? motif(commande) : motif.test(commande)) {
    process.stderr.write(
      `Commande bloquée par garde-commandes.js : ${raison}.\n` +
      `Commande : ${commande.slice(0, 300)}\n` +
      `Proposez une alternative plus sûre, ou demandez à l'utilisateur de l'exécuter lui-même.\n`);
    process.exit(2);
  }
}
process.exit(0);
