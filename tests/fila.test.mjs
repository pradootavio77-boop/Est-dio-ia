import './stubs/registrar.mjs';
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const nova = () => fs.mkdtempSync(path.join(os.tmpdir(), 'fila-'));
const RAIZ = new URL('..', import.meta.url).pathname;

function ambiente() {
  const base = nova();
  return { JOBS_DIR: path.join(base, 'jobs'), OUTPUT_DIR: path.join(base, 'out') };
}

function iniciar(modo, env) {
  return spawn(
    process.execPath,
    ['--import', './tests/stubs/registrar.mjs', 'tests/fixtures/processo.mjs', modo],
    { cwd: RAIZ, env: { ...process.env, ...env } }
  );
}

// Espera começar a renderizar e derruba o processo sem aviso.
function derrubarDuranteRender(modo, env) {
  return new Promise((resolve, reject) => {
    const filho = iniciar(modo, env);
    let erros = '';
    filho.stderr.on('data', d => (erros += d));
    filho.stdout.on('data', d => {
      if (String(d).includes('RENDERIZANDO')) filho.kill('SIGKILL');
    });
    filho.on('exit', (_, sinal) => (sinal === 'SIGKILL' ? resolve() : reject(new Error(erros))));
  });
}

function concluir(env) {
  return new Promise((resolve, reject) => {
    const filho = iniciar('concluir', env);
    let saida = '';
    let erros = '';
    filho.stdout.on('data', d => (saida += d));
    filho.stderr.on('data', d => (erros += d));
    filho.on('exit', codigo => (codigo === 0 ? resolve(JSON.parse(saida)) : reject(new Error(erros))));
  });
}

test('jobs pendentes sobrevivem à queda do servidor', async () => {
  const env = ambiente();
  await derrubarDuranteRender('enfileirar', env);
  const { resumo, jobs, outroUsuario } = await concluir(env);

  assert.equal(resumo.retomados, 2);
  assert.deepEqual(jobs.map(j => j.status), ['concluido', 'concluido']);
  for (const job of jobs) assert.ok(fs.existsSync(path.join(env.OUTPUT_DIR, job.fileName)));
  assert.equal(outroUsuario.length, 0);
  assert.equal(fs.readdirSync(env.JOBS_DIR).filter(n => n.includes('payload')).length, 0);
});

test('job que derruba o servidor duas vezes não é repetido para sempre', async () => {
  const env = ambiente();
  await derrubarDuranteRender('enfileirar', env);
  await derrubarDuranteRender('travar', env);
  const { resumo, jobs } = await concluir(env);
  const porTitulo = Object.fromEntries(jobs.map(j => [j.titulo, j]));

  assert.equal(resumo.falhos, 1);
  assert.equal(porTitulo.primeiro.status, 'erro');
  assert.equal(porTitulo.segundo.status, 'concluido');
});

const env = ambiente();
Object.assign(process.env, env, { MAX_RENDER_TIMEOUT_MS: '30000' });
const fila = await import('../render-service.js');
const tique = () => new Promise(r => setImmediate(r));
const ate = async cond => {
  while (!cond()) await tique();
};

test('tempo limite cancela a renderização antes de iniciar a próxima', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  const eventos = [];
  globalThis.__renderFalso = async ({ cancelSignal, outputLocation }) => {
    if (eventos.length) {
      eventos.push('segundo-iniciou');
      fs.writeFileSync(outputLocation, 'ok');
      return;
    }
    fs.writeFileSync(outputLocation, 'incompleto');
    eventos.push('primeiro-iniciou');
    await new Promise((_, rejeitar) =>
      cancelSignal(() => {
        eventos.push('primeiro-cancelado');
        rejeitar(new Error('cancelled'));
      })
    );
  };

  const a = fila.enfileirarRender({ title: 'lento' });
  const b = fila.enfileirarRender({ title: 'rapido' });
  const falha = assert.rejects(a.promise, /limite de tempo/);
  await ate(() => eventos.length === 1);
  mock.timers.tick(30000);
  await falha;
  await b.promise;
  mock.timers.reset();

  assert.deepEqual(eventos, ['primeiro-iniciou', 'primeiro-cancelado', 'segundo-iniciou']);
  assert.equal(fs.readdirSync(env.OUTPUT_DIR).length, 1, 'MP4 incompleto foi removido');
});

test('atualização atrasada não sobrescreve o status final', async () => {
  delete globalThis.__renderFalso;
  const gravados = [];
  let atraso = 40;
  const { promise } = fila.enfileirarRender(
    { title: 'ordem' },
    {
      onUpdate: async job => {
        await new Promise(r => setTimeout(r, (atraso = Math.max(0, atraso - 20))));
        gravados.push(job.status);
      }
    }
  );
  await promise;
  await new Promise(r => setTimeout(r, 100));
  assert.deepEqual(gravados, ['em_fila', 'renderizando', 'concluido']);
});

test('rota síncrona não deixa job salvo em disco', async () => {
  const antes = fs.readdirSync(env.JOBS_DIR).length;
  await fila.renderVideo({ title: 'sincrono' });
  assert.equal(fs.readdirSync(env.JOBS_DIR).length, antes);
});
