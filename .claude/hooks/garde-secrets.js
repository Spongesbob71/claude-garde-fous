#!/usr/bin/env node
// garde-secrets.js — Hook PreToolUse pour Claude Code.
// Empêche Claude de lire, modifier ou afficher des fichiers de secrets
// (.env, clés privées, identifiants cloud…) via Read/Edit/Write/MultiEdit/Grep/Bash.
// Les fichiers d'exemple (.env.example, .env.sample, .env.template) restent autorisés.
// Code de sortie 2 = accès refusé, avec explication pour Claude. Zéro dépendance.
'use strict';

// Noms ou chemins considérés comme secrets (insensible à la casse).
const SECRETS = [
  /(^|[\\/\s"'=])\.env(\.(?!example\b|sample\b|template\b|dist\b)[\w.*-]+)?(?=$|[\s"';|&)*])/i,
  /\.(pem|key|p12|pfx|jks|keystore|ppk|kdbx)(?=$|[\s"';|&)])/i,
  /(^|[\\/\s"'])id_(rsa|dsa|ecdsa|ed25519)(?!\.pub)(?=$|[\s"';|&)])/i,
  /(^|[\\/\s"'])(credentials|credentials\.json|service-account[\w-]*\.json|secrets?\.(json|ya?ml|toml))(?=$|[\s"';|&)])/i,
  /(^|[\\/\s"'])\.(npmrc|pypirc|netrc|pgpass|git-credentials)(?=$|[\s"';|&)])/i,
  /(^|[\\/\s"'])\.aws[\\/](credentials|config)(?=$|[\s"';|&)])/i,
  /(^|[\\/\s"'])\.ssh[\\/]/i,
  /(^|[\\/\s"'])\.docker[\\/]config\.json/i,
  /(^|[\\/\s"'])\.kube[\\/]config/i,
];

// Commandes shell qui affichent des variables d'environnement complètes.
const DUMP_ENV = /(^|[;&|]\s*)(printenv|env)\s*($|[;&|>])|\bGet-ChildItem\s+env:|\bgci\s+env:|\bset\s*($|[;&|>])/i;

function lireEntree() {
  try { return JSON.parse(require('fs').readFileSync(0, 'utf8') || '{}'); }
  catch { return {}; }
}

const e = lireEntree();
const t = e.tool_input || {};
const cibles = [t.file_path, t.path, t.notebook_path, t.glob, t.command].filter(Boolean);

function refuser(quoi) {
  process.stderr.write(
    `Accès refusé par garde-secrets.js : « ${String(quoi).slice(0, 200)} » ressemble à un fichier de secrets.\n` +
    `Ne lisez pas et n'affichez pas de secrets. Utilisez le fichier d'exemple (ex. .env.example) ` +
    `ou demandez à l'utilisateur le nom des variables nécessaires, jamais leurs valeurs.\n`);
  process.exit(2);
}

for (const c of cibles) {
  const s = String(c);
  if (SECRETS.some((m) => m.test(s))) refuser(s);
}
if (t.command && DUMP_ENV.test(t.command)) refuser(t.command);
process.exit(0);
