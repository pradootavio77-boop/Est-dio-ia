import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  mascararChaveApi,
  criptografarChaveByok,
  descriptografarChaveByok
} from '../server/services/vault.js';

const SECRET_TESTE = 'segredo-local-apenas-para-testes-aes256';

test('mascararChaveApi oculta o miolo da chave sem expor segredos', () => {
  assert.equal(mascararChaveApi(''), '');
  assert.equal(mascararChaveApi('123456'), '****');
  assert.equal(mascararChaveApi('sk-1234567890abcdef'), 'sk-...cdef');
});

test('criptografarChaveByok / descriptografarChaveByok faz ida e volta segura e rejeita adulteracao', () => {
  const original = 'sk-exemplo-local-de-teste-9988';
  const cifrado = criptografarChaveByok(original, SECRET_TESTE);

  assert.notEqual(cifrado.encryptedKey, original);
  assert.ok(cifrado.iv);
  assert.ok(cifrado.tag);
  assert.equal(cifrado.mascara, 'sk-...9988');

  const recuperado = descriptografarChaveByok(cifrado, SECRET_TESTE);
  assert.equal(recuperado, original);

  // Adulteração da tag deve falhar
  const tagBuf = Buffer.from(cifrado.tag, 'base64');
  tagBuf[0] ^= 0xff;
  assert.throws(() => descriptografarChaveByok({ ...cifrado, tag: tagBuf.toString('base64') }, SECRET_TESTE));

  // Secret curto deve falhar
  assert.throws(() => criptografarChaveByok(original, 'curto'), /16 caracteres/);
});

test('GET /api/diagnostico expoe byokVaultConfigurado sem vazar segredo', async t => {
  const probe = createServer();
  await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));

  const app = spawn(process.execPath, ['server.js'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      BYOK_VAULT_SECRET: SECRET_TESTE
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';
  app.stdout.on('data', c => { output += c.toString(); });
  app.stderr.on('data', c => { output += c.toString(); });
  t.after(async () => {
    app.kill('SIGTERM');
    await once(app, 'exit').catch(() => {});
  });

  let ready = false;
  for (let i = 0; i < 150; i += 1) {
    if (output.includes('Estúdio IA funcionando')) { ready = true; break; }
    if (app.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, `server failed to start: ${output}`);

  const res = await fetch(`http://127.0.0.1:${port}/api/diagnostico`);
  assert.equal(res.status, 200);
  const texto = await res.text();
  assert.equal(texto.includes(SECRET_TESTE), false);
  const json = JSON.parse(texto);
  assert.equal(json.byokVaultConfigurado, true);
});
