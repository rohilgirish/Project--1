import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseEnv } from 'node:util';

// Run from repository root with Node 22 after building.
// Never print configuration values. This is a conservative preflight, not a complete secret audit.
const env = {};
for (const name of ['.env', '.env.local', '.env.production', '.env.production.local']) {
  if (existsSync(name)) Object.assign(env, parseEnv(readFileSync(name, 'utf8')));
}
Object.assign(env, process.env);
const required = [
  'VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID', 'VITE_FIREBASE_RECAPTCHA_KEY',
];
const errors = [];
for (const key of required) {
  const value = env[key]?.trim();
  if (!value || /your[-_ ]|placeholder|standby|^0{8}-|^6Lx{8}/i.test(value))
    errors.push('Missing or placeholder production configuration: ' + key);
}
if (env.VITE_FIREBASE_PROJECT_ID !== 'labtrace-ai-6bd20') errors.push('Unexpected Firebase project.');
if (env.VITE_FIREBASE_APP_ID && !/^1:\d+:web:[a-f0-9]+$/i.test(env.VITE_FIREBASE_APP_ID))
  errors.push('Invalid Firebase web app ID format.');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isSymbolicLink()) { errors.push('Unexpected symbolic link in deployment tree.'); return []; }
    return entry.isDirectory() ? walk(path) : [path];
  });
}
if (!existsSync('dist/index.html')) errors.push('No production entry point; run npm run build.');
if (existsSync('dist')) {
  const files = walk('dist');
  const textAssets = files.filter(p => /\.(js|mjs|css|html|json|txt|svg)$/i.test(p));
  const content = textAssets.map(p => readFileSync(p, 'utf8')).join('\n');
  for (const key of required) {
    const value = env[key]?.trim();
    if (value && !content.includes(value)) errors.push('Production build missing expected client configuration: ' + key);
  }
  // Compare against every locally known debug token, not just the final environment value.
  const debugTokens = new Set([process.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN]);
  for (const name of ['.env', '.env.local', '.env.production', '.env.production.local', 'phase1-firebase-harness/.env.local']) {
    if (existsSync(name)) debugTokens.add(parseEnv(readFileSync(name, 'utf8')).VITE_FIREBASE_APPCHECK_DEBUG_TOKEN);
  }
  for (const token of debugTokens) {
    if (token && token.trim() && content.includes(token.trim()))
      errors.push('Known development debug credential appears in production assets.');
  }
  if (files.some(p => /(?:^|[\\/])\.env(?:\.|$)|\.(?:pem|key|map|zip)$/i.test(p)))
    errors.push('Unexpected environment, key, source map or archive in deployment tree.');
}
if (errors.length) {
  for (const error of new Set(errors)) console.error('FAIL: ' + error);
  process.exitCode = 1;
} else {
  console.log('PASS: Expected production configuration and known-token checks. Live App Check, runtime privacy and history scans remain separate requirements.');
}
