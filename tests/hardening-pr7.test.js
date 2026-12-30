import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.cwd());

test('Ciclo 1: wrangler.jsonc existe, serve ./dist como SPA e nao contem segredos nem $schema quebrado', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'wrangler.jsonc'), 'utf8');
  assert.doesNotMatch(raw, /node_modules\/wrangler\/config-schema\.json/);
  assert.doesNotMatch(raw, /SERVICE_ROLE|AI_ENCRYPTION|BYOK_VAULT_SECRET|sk-/i);
  const semComentarios = raw
    .split('\n')
    .filter(linha => !linha.trim().startsWith('//'))
    .join('\n');
  const parsed = JSON.parse(semComentarios);
  assert.equal(parsed.name, 'pradodigital');
  assert.equal(parsed.assets?.directory, './dist');
  assert.equal(parsed.assets?.not_found_handling, 'single-page-application');
});

test('Ciclo 2: server.js desabilita x-powered-by, define headers de seguranca e unifica RENDER_WORKERS padrao = 1', () => {
  const serverSrc = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
  const metaSrc = fs.readFileSync(path.join(ROOT, 'server/routes/studioMetaRoutes.js'), 'utf8');

  assert.match(serverSrc, /app\.disable\('x-powered-by'\)/);
  assert.match(serverSrc, /X-Content-Type-Options/);
  assert.match(serverSrc, /Referrer-Policy/);
  assert.match(serverSrc, /RENDER_WORKERS\)\s*\|\|\s*1/);
  assert.match(metaSrc, /RENDER_WORKERS\)\s*\|\|\s*1/);
  assert.doesNotMatch(metaSrc, /RENDER_WORKERS\)\s*\|\|\s*2/);
  assert.match(metaSrc, /aiEncryptionConfigurado/);
});

test('Ciclo 3: .github/workflows/render-e2e.yml esta presente e intacto na branch motion-studio/evolucao', () => {
  const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/render-e2e.yml'), 'utf8');
  assert.match(wf, /workflow_dispatch:/);
  assert.match(wf, /npm test/);
  assert.match(wf, /E2E_RENDER:\s*'1'/);
  assert.match(wf, /npm run verify:build/);
});
