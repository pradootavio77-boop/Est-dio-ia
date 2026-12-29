import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();

async function ler(relPath) {
  return fs.readFile(path.join(ROOT, relPath), 'utf-8');
}

test('render.staging.yaml esta isolado de producao e aponta para motion-studio/evolucao', async () => {
  const staging = await ler('render.staging.yaml');
  const prod = await ler('render.yaml');

  // Produção intacta
  assert.match(prod, /name:\s*Opradodigital/);
  assert.match(prod, /branch:\s*main/);

  // Staging separado e gratuito
  assert.match(staging, /name:\s*estudio-ia-staging/);
  assert.match(staging, /branch:\s*motion-studio\/evolucao/);
  assert.match(staging, /plan:\s*free/);
  assert.match(staging, /healthCheckPath:\s*\/api\/status/);
  assert.match(staging, /key:\s*PORT\s*\n\s*value:\s*"3000"/);
  assert.match(staging, /key:\s*REMOTION_BROWSER_EXECUTABLE\s*\n\s*value:\s*\/usr\/bin\/chromium/);

  // Novas variáveis de cota e workers (Fases 4–5)
  assert.match(staging, /key:\s*RENDER_WORKERS/);
  assert.match(staging, /key:\s*RENDER_QUOTA_DAILY_TOTAL/);
  assert.match(staging, /key:\s*RENDER_QUOTA_DAILY_3D/);

  // Nenhum segredo em texto claro ou URL de produção embutida
  for (const segredo of ['SUPABASE_SERVICE_ROLE_KEY', 'AI_ENCRYPTION', 'SUPABASE_URL', 'ALLOWED_ORIGINS', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLIC', 'VITE_VOICE_API_URL']) {
    const regex = new RegExp(`key:\\s*${segredo}\\s*\\n\\s*sync:\\s*false`);
    assert.match(staging, regex, `${segredo} deve usar sync: false`);
  }
  assert.doesNotMatch(staging, /opradodigital\.onrender\.com/i);
  assert.doesNotMatch(staging, /est-dio-ia-green\.vercel\.app/i);
  assert.doesNotMatch(staging, /https:\/\/[a-z0-9-]+\.supabase\.co/i);
});

test('Dockerfile expoe porta 3000, usa Chromium do sistema e nao recebe segredos via ARG', async () => {
  const dockerfile = await ler('Dockerfile');
  assert.match(dockerfile, /^FROM node:22-bookworm-slim/m);
  assert.match(dockerfile, /ffmpeg/);
  assert.match(dockerfile, /chromium/);
  assert.match(dockerfile, /REMOTION_BROWSER_EXECUTABLE=\/usr\/bin\/chromium/);
  assert.match(dockerfile, /npm ci --legacy-peer-deps/);
  assert.match(dockerfile, /EXPOSE 3000/);

  // Nunca passar segredos em ARG/ENV de build do frontend
  assert.doesNotMatch(dockerfile, /^ARG\s+.*(SERVICE_ROLE|AI_ENCRYPTION|SECRET|PASSWORD)/im);
});

test('vercel.json contem apenas rewrite SPA sem URLs ou segredos fixos', async () => {
  const raw = await ler('vercel.json');
  const parsed = JSON.parse(raw);
  assert.ok(Array.isArray(parsed.rewrites));
  assert.equal(parsed.rewrites[0]?.destination, '/index.html');
  assert.doesNotMatch(raw, /opradodigital\.onrender\.com/i);
  assert.doesNotMatch(raw, /supabase\.co/i);
  assert.doesNotMatch(raw, /SERVICE_ROLE|AI_ENCRYPTION/i);
});

test('.env.example nao contem chaves reais e documenta variaveis das Fases 3-5', async () => {
  const envEx = await ler('.env.example');
  assert.match(envEx, /RENDER_WORKERS=/);
  assert.match(envEx, /RENDER_QUOTA_DAILY_TOTAL=/);
  assert.match(envEx, /RENDER_QUOTA_DAILY_3D=/);
  assert.match(envEx, /PIPER_BIN=/);
  assert.match(envEx, /PIPER_MODEL=/);
  assert.doesNotMatch(envEx, /AIza[0-9A-Za-z_-]{20,}/);
  assert.doesNotMatch(envEx, /sk-[0-9A-Za-z_-]{20,}/);
  assert.doesNotMatch(envEx, /gsk_[0-9A-Za-z_-]{20,}/);
  assert.doesNotMatch(envEx, /eyJhbGciOi[0-9A-Za-z._-]{20,}/);
});
