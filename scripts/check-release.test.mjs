import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const script = fileURLToPath(new URL('./check-release.mjs', import.meta.url));
// Fabricated test values only. No live project credentials are used.
const fixture = {
  VITE_FIREBASE_API_KEY: 'test-only-public-client-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'test.invalid',
  VITE_FIREBASE_PROJECT_ID: 'labtrace-ai-6bd20',
  VITE_FIREBASE_APP_ID: '1:123456789:web:abcd1234',
  VITE_FIREBASE_RECAPTCHA_KEY: 'test-only-public-site-key',
};
function exercise({config=fixture, assets=Object.values(fixture).join(';'), debug=false, archive=false}={}) {
  const cwd=mkdtempSync(join(tmpdir(),'labtrace-release-'));
  try {
    const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('VITE_FIREBASE_')));
    mkdirSync(join(cwd,'dist'));
    writeFileSync(join(cwd,'dist','index.html'),'<html></html>');
    writeFileSync(join(cwd,'dist','app.js'),assets);
    writeFileSync(join(cwd,'.env.local'),Object.entries(config).map(([k,v])=>k+'='+v).join('\n')+
      (debug?'\nVITE_FIREBASE_APPCHECK_DEBUG_TOKEN=test-only-debug-credential':''));
    if(archive) writeFileSync(join(cwd,'dist','private.zip'),'fixture');
    return spawnSync(process.execPath,[script],{cwd,env,encoding:'utf8'});
  } finally { rmSync(cwd,{recursive:true,force:true}); }
}
test('accepts expected public configuration in built assets',()=>{
  const result=exercise(); assert.equal(result.status,0,result.stderr);
});
test('blocks missing or mismatched production config',()=>{
  const result=exercise({config:{...fixture,VITE_FIREBASE_PROJECT_ID:'wrong-project'}});
  assert.equal(result.status,1); assert.match(result.stderr,/Unexpected Firebase project/);
});
test('blocks known debug credential without printing it',()=>{
  const result=exercise({debug:true,assets:Object.values(fixture).join(';')+';test-only-debug-credential'});
  assert.equal(result.status,1); assert.match(result.stderr,/Known development debug credential/);
  assert.doesNotMatch(result.stdout+result.stderr,/test-only-debug-credential/);
});
test('blocks standby build missing actual config',()=>{
  const result=exercise({assets:'empty'});
  assert.equal(result.status,1); assert.match(result.stderr,/missing expected client configuration/);
});
test('rejects archives in release directory',()=>{
  const result=exercise({archive:true}); assert.equal(result.status,1);
  assert.match(result.stderr,/Unexpected environment, key, source map or archive/);
});
