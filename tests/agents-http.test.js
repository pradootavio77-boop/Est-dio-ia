// Teste HTTP do fluxo real de agentes e organização de roteiro usando um
// Ollama falso local (sem custo e sem rede externa) e um Supabase falso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createServer as createNetServer } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const USUARIO_A = '11111111-1111-4111-8111-111111111111';
const USUARIO_B = '22222222-2222-4222-8222-222222222222';
const TOKEN_A = 'token-user-a';
const TOKEN_B = 'token-user-b';

function listen(server) {
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

async function lerCorpo(req) {
  const partes = [];
  for await (const parte of req) partes.push(parte);
  return Buffer.concat(partes);
}

function portaLivre() {
  return new Promise((resolve, reject) => {
    const srv = createNetServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function criarSupabaseFalso() {
  const estado = {
    agent_runs: [],
    videos_finais: [
      {
        id: 'video-a-1',
        user_id: USUARIO_A,
        titulo: 'Meu vídeo A',
        tamanho_bytes: 2048,
        duracao_segundos: 5,
        formato: 'mp4',
        criado_em: '2026-12-28T10:00:00.000Z',
        render_job_id: 'job-a-1',
        storage_path: `${USUARIO_A}/job-a-1/00000000-0000-4000-8000-000000000001.mp4`
      },
      {
        id: 'video-b-1',
        user_id: USUARIO_B,
        titulo: 'Meu vídeo B',
        tamanho_bytes: 1024,
        duracao_segundos: 3,
        formato: 'mp4',
        criado_em: '2026-12-28T11:00:00.000Z',
        render_job_id: 'job-b-1',
        storage_path: `${USUARIO_B}/job-b-1/00000000-0000-4000-8000-000000000002.mp4`
      }
    ],
    requisicoes: []
  };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    estado.requisicoes.push(`${req.method} ${url.pathname}`);
    const json = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(body === undefined ? '' : JSON.stringify(body));
    };

    if (url.pathname === '/auth/v1/user') {
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
      const userId = token === TOKEN_A ? USUARIO_A : token === TOKEN_B ? USUARIO_B : null;
      if (!userId) return json(401, { message: 'invalid token' });
      return json(200, {
        id: userId,
        aud: 'authenticated',
        role: 'authenticated',
        email: `${userId}@example.test`,
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: {},
        created_at: '2026-01-01T00:00:00.000Z'
      });
    }

    if (url.pathname.startsWith('/rest/v1/')) {
      const tabela = decodeURIComponent(url.pathname.slice('/rest/v1/'.length));
      if (tabela === 'agent_runs') {
        if (req.method === 'GET') {
          const filtroUser = url.searchParams.get('user_id');
          const esperado = filtroUser?.startsWith('eq.') ? filtroUser.slice(3) : null;
          const linhas = estado.agent_runs
            .filter(row => !esperado || row.user_id === esperado)
            .sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)))
            .slice(0, Number(url.searchParams.get('limit')) || 20);
          return json(200, linhas);
        }
        if (req.method === 'POST') {
          const corpo = JSON.parse((await lerCorpo(req)).toString('utf8') || '[]');
          const itens = Array.isArray(corpo) ? corpo : [corpo];
          for (const item of itens) {
            const idx = estado.agent_runs.findIndex(row => row.id === item.id);
            if (idx >= 0) estado.agent_runs[idx] = item;
            else estado.agent_runs.push(item);
          }
          return json(201, itens.map(item => ({ id: item.id })));
        }
      }
      if (tabela === 'videos_finais' && req.method === 'GET') {
        const filtroUser = url.searchParams.get('user_id');
        const esperado = filtroUser?.startsWith('eq.') ? filtroUser.slice(3) : null;
        const filtroJob = url.searchParams.get('render_job_id');
        const jobEsperado = filtroJob?.startsWith('eq.') ? filtroJob.slice(3) : null;
        const linhas = estado.videos_finais.filter(row =>
          (!esperado || row.user_id === esperado) &&
          (!jobEsperado || row.render_job_id === jobEsperado)
        );
        const colunas = (url.searchParams.get('select') || '*')
          .split(',')
          .map(campo => campo.trim())
          .filter(Boolean);
        const projetar = linha => {
          if (colunas.includes('*')) return linha;
          const saida = {};
          for (const coluna of colunas) {
            if (coluna in linha) saida[coluna] = linha[coluna];
          }
          return saida;
        };
        const aceitaObjetoUnico = /vnd\.pgrst\.object/.test(req.headers.accept || '');
        if (aceitaObjetoUnico) return json(200, linhas[0] ? projetar(linhas[0]) : null);
        return json(200, linhas.map(projetar));
      }
      if (req.method === 'GET') return json(200, []);
      return json(201, []);
    }

    return json(404, { message: `rota falsa não implementada: ${req.method} ${url.pathname}` });
  });

  return { server, estado };
}

function criarOllamaFalso() {
  const estado = { chamadas: [] };

  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const json = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(body));
    };

    if (req.method === 'GET' && url.pathname === '/api/tags') {
      return json(200, { models: [{ name: 'fake-model', model: 'fake-model', size: 123 }] });
    }

    if (req.method === 'POST' && url.pathname === '/api/chat') {
      const corpo = JSON.parse((await lerCorpo(req)).toString('utf8') || '{}');
      const mensagens = Array.isArray(corpo.messages) ? corpo.messages : [];
      const system = mensagens.find(m => m.role === 'system')?.content || '';
      const user = mensagens.find(m => m.role === 'user')?.content || '';
      estado.chamadas.push({ model: corpo.model, format: corpo.format, system, user });

      let conteudo = '{}';

      if (system.includes('Você é Script')) {
        conteudo = JSON.stringify({
          title: 'Título Ollama',
          scenes: [
            {
              name: 'Cena IA 1',
              description: 'Lia corre pela floresta ao amanhecer.',
              dialogue: 'Lia: Vamos encontrar a luz!',
              action: 'correr',
              background: '#112233',
              durationInSeconds: 4
            },
            {
              name: 'Cena IA 2',
              description: 'Lia comemora ao encontrar a luz.',
              dialogue: '',
              action: 'comemorar',
              background: '#445566',
              durationInSeconds: 6
            }
          ]
        });
      } else if (system.includes('Você é Avatar')) {
        conteudo = JSON.stringify({
          fichas: [
            { nome: 'Lia', tracosFixos: 'cabelo azul, casaco amarelo', expressaoPadrao: 'determinada' }
          ]
        });
      } else if (system.includes('Você é Mundo')) {
        conteudo = JSON.stringify({
          cenarios: [
            { cena: 1, nome: 'Floresta IA', corFundo: '#0a1b2c', ambienteSugerido: 'Floresta densa ao amanhecer' },
            { cena: 2, nome: 'Clareira IA', corFundo: '#102030', ambienteSugerido: 'Clareira iluminada' }
          ]
        });
      } else if (system.includes('Você é Cinema')) {
        conteudo = JSON.stringify({
          storyboard: [
            { cena: 1, plano: 'Plano geral IA', camera: 'pan_direita', transicao: 'corte', foco: 'Corrida' },
            { cena: 2, plano: 'Close-up IA', camera: 'zoom_in', transicao: 'fade', foco: 'Alegria' }
          ]
        });
      } else if (system.includes('Você é Vision')) {
        conteudo = JSON.stringify({
          guiaVisual: { iluminacao: 'Luz dourada IA', paleta: 'Azul e dourado', enquadramento: 'Planos amplos' },
          promptsImagemPorCena: [
            { cena: 1, prompt: 'Prompt IA 1' },
            { cena: 2, prompt: 'Prompt IA 2' }
          ]
        });
      } else if (user.includes('Você é o roteirista profissional')) {
        conteudo = JSON.stringify({
          title: 'Roteiro Ollama',
          scenes: [
            {
              name: 'Abertura',
              description: 'Lia observa a floresta.',
              dialogue: 'Lia: Que lugar incrível!',
              action: 'conversar',
              background: '#123456'
            },
            {
              name: 'Descoberta',
              description: 'Lia encontra uma luz brilhante.',
              dialogue: '',
              action: 'reagir',
              background: '#654321'
            }
          ]
        });
      }

      return json(200, {
        model: corpo.model,
        message: { role: 'assistant', content: conteudo },
        prompt_eval_count: 40,
        eval_count: 20
      });
    }

    return json(404, { error: 'rota falsa não implementada' });
  });

  return { server, estado };
}

async function iniciarServidor(t, { fakeSupabaseUrl, ollamaUrl }) {
  const porta = await portaLivre();
  const outputDir = await mkdtemp(path.join(os.tmpdir(), 'estudio-agentes-http-'));
  t.after(() => rm(outputDir, { recursive: true, force: true }));
  let saida = '';
  const filho = spawn(process.execPath, ['server.js'], {
    cwd: path.resolve(import.meta.dirname, '..'),
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(porta),
      OUTPUT_DIR: outputDir,
      SUPABASE_URL: fakeSupabaseUrl,
      SUPABASE_SERVICE_ROLE_KEY: 'dummy-service-key-for-local-test',
      SUPABASE_VIDEO_BUCKET: 'videos-finais',
      AI_ENCRYPTION: '0'.repeat(64),
      OLLAMA_BASE_URL: ollamaUrl,
      OLLAMA_DEFAULT_MODEL: 'fake-model',
      MAX_AGENT_AI_CALLS: '8',
      AGENT_TIMEOUT_MS: '5000'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  filho.stdout.on('data', chunk => { saida += chunk.toString(); });
  filho.stderr.on('data', chunk => { saida += chunk.toString(); });
  t.after(() => { filho.kill('SIGTERM'); });

  const base = `http://127.0.0.1:${porta}`;
  const limite = Date.now() + 20000;
  while (Date.now() < limite) {
    if (filho.exitCode !== null) throw new Error(`Servidor encerrou antes de subir: ${saida}`);
    try {
      const resp = await fetch(`${base}/api/status`);
      if (resp.ok) return { base, saida: () => saida };
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Servidor não respondeu em 20s: ${saida}`);
}

test('agentes executam via HTTP em modo local e com Ollama falso (sem custo)', async t => {
  const fakeSupabase = criarSupabaseFalso();
  const ollama = criarOllamaFalso();
  const fakeSupabaseUrl = `http://127.0.0.1:${await listen(fakeSupabase.server)}`;
  const ollamaUrl = `http://127.0.0.1:${await listen(ollama.server)}`;
  t.after(() => fakeSupabase.server.close());
  t.after(() => ollama.server.close());

  const { base } = await iniciarServidor(t, { fakeSupabaseUrl, ollamaUrl });

  const status = await (await fetch(`${base}/api/status`)).json();
  assert.equal(status.ollamaConfigurado, true);
  assert.equal(status.ollamaModeloPadrao, 'fake-model');

  const catalogo = await (await fetch(`${base}/api/ia/provedores`)).json();
  const ollamaInfo = catalogo.provedores.find(p => p.id === 'ollama');
  assert.equal(ollamaInfo.configuradoNoServidor, true);
  assert.equal(ollamaInfo.exigeChaveCliente, false);

  const semToken = await fetch(`${base}/api/agentes/executar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ roteiro: 'teste' })
  });
  assert.equal(semToken.status, 401);

  const payloadBase = {
    title: 'Projeto HTTP',
    roteiro: 'Lia corre pela floresta e encontra uma luz. Ela comemora.',
    genero: 'Aventura',
    estiloVisual: '3D',
    quantidadeCenas: 2,
    voz: 'pt-BR-FranciscaNeural',
    personagens: [
      { id: 'p1', name: 'Lia', description: 'Exploradora', style: '3D', hair: 'azul', outfit: 'casaco amarelo' }
    ]
  };

  // 1) Modo local pelo endpoint real.
  const respLocal = await fetch(`${base}/api/agentes/executar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN_A}` },
    body: JSON.stringify({ ...payloadBase, provedor: 'ollama', usarIA: false })
  });
  assert.equal(respLocal.status, 200);
  const local = await respLocal.json();
  assert.equal(local.sucesso, true);
  assert.equal(local.status, 'concluido');
  assert.equal(local.modo, 'local');
  assert.equal(local.etapas.length, 12);
  assert.equal(local.metricas.chamadasIA, 0);
  assert.equal(ollama.estado.chamadas.length, 0);
  assert.ok(local.scenes.length >= 1);
  assert.ok(local.scenes.every(cena => cena.durationInSeconds >= 1));
  assert.ok(local.saidas.editor.projetoMontado.legendas.srt.length > 0);

  // 2) Modo IA com Ollama falso: 5 chamadas reais pelo adaptador HTTP.
  const respIA = await fetch(`${base}/api/agentes/executar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN_A}` },
    body: JSON.stringify({ ...payloadBase, provedor: 'ollama', usarIA: true })
  });
  assert.equal(respIA.status, 200);
  const ia = await respIA.json();
  assert.equal(ia.sucesso, true, ia.mensagem);
  assert.equal(ia.status, 'concluido', JSON.stringify(ia.erros));
  assert.equal(ia.modo, 'hibrido');
  assert.equal(ia.metricas.chamadasIA, 5);
  assert.equal(ia.metricas.provedorUtilizado, 'ollama');
  assert.equal(ia.metricas.modeloUtilizado, 'fake-model');
  assert.equal(ia.metricas.tokensTotal, 300);
  assert.equal(ia.title, 'Título Ollama');
  assert.equal(ia.scenes.length, 2);
  assert.equal(ia.saidas.script.origem, 'ia:ollama');
  assert.equal(ia.saidas.avatar.origem, 'ia:ollama');
  assert.equal(ia.saidas.mundo.origem, 'ia:ollama');
  assert.equal(ia.saidas.cinema.origem, 'ia:ollama');
  assert.equal(ia.saidas.vision.origem, 'ia:ollama');
  assert.equal(ia.saidas.editor.duracaoTotalSegundos, 10);
  assert.ok(ollama.estado.chamadas.every(c => c.format === 'json'));
  assert.ok(ollama.estado.chamadas.every(c => c.model === 'fake-model'));

  // 3) Histórico persistido no Supabase falso e isolado por usuário.
  const histA = await (await fetch(`${base}/api/agentes/execucoes`, {
    headers: { Authorization: `Bearer ${TOKEN_A}` }
  })).json();
  assert.equal(histA.sucesso, true);
  assert.equal(histA.origem, 'supabase');
  assert.equal(histA.execucoes.length, 2);
  assert.ok(histA.execucoes.some(item => item.modo === 'hibrido'));

  const histB = await (await fetch(`${base}/api/agentes/execucoes`, {
    headers: { Authorization: `Bearer ${TOKEN_B}` }
  })).json();
  assert.equal(histB.sucesso, true);
  assert.equal(histB.execucoes.length, 0);

  // 4) Organizar roteiro com Ollama falso pelo endpoint real.
  const respRoteiro = await fetch(`${base}/api/organizar-roteiro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN_A}` },
    body: JSON.stringify({
      roteiro: 'Lia observa a floresta e encontra uma luz.',
      genero: 'Aventura',
      estiloVisual: '3D',
      quantidadeCenas: 2,
      provedor: 'ollama'
    })
  });
  assert.equal(respRoteiro.status, 200);
  const roteiro = await respRoteiro.json();
  assert.equal(roteiro.sucesso, true, roteiro.mensagem);
  assert.equal(roteiro.title, 'Roteiro Ollama');
  assert.equal(roteiro.provedorUtilizado, 'ollama');
  assert.equal(roteiro.modeloUtilizado, 'fake-model');
  assert.equal(roteiro.scenes.length, 2);
  assert.equal(roteiro.scenes[0].action, 'conversar');
  assert.equal(roteiro.uso.tokensTotal, 60);

  // 5) Teste de conexão Ollama pelo endpoint real (GET /api/tags no falso).
  const respTeste = await fetch(`${base}/api/ia/testar-conexao`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN_A}` },
    body: JSON.stringify({ provider: 'ollama' })
  });
  assert.equal(respTeste.status, 200);
  const teste = await respTeste.json();
  assert.equal(teste.sucesso, true);
  assert.equal(teste.valido, true);
  assert.equal(teste.totalModelos, 1);

  // 6) Legendas públicas continuam funcionando com as cenas retornadas.
  const respLegendas = await fetch(`${base}/api/legendas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenes: roteiro.scenes, sceneDurations: roteiro.scenes.map(() => 5) })
  });
  assert.equal(respLegendas.status, 200);
  const legendas = await respLegendas.json();
  assert.equal(legendas.sucesso, true);
  assert.match(legendas.srt, /Que lugar incrível/);

  // 7) Plano do Atlas pelo endpoint real, sem autenticação e sem IA.
  const respPlano = await fetch(`${base}/api/agentes/plano`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payloadBase)
  });
  assert.equal(respPlano.status, 200);
  const plano = await respPlano.json();
  assert.equal(plano.sucesso, true);
  assert.ok(plano.plano.totalAgentesAtivosNoPlano >= 1);
  assert.ok(Array.isArray(plano.plano.ondasParalelas));
  assert.equal(plano.plano.totalAgentesCatalogo, 12);

  // 8) Biblioteca em nuvem isola os vídeos por usuário autenticado.
  const bibliotecaA = await (await fetch(`${base}/api/videos`, {
    headers: { Authorization: `Bearer ${TOKEN_A}` }
  })).json();
  assert.equal(bibliotecaA.sucesso, true);
  assert.deepEqual(bibliotecaA.videos.map(v => v.id), ['video-a-1']);
  assert.equal(bibliotecaA.videos[0].storage_path, undefined);

  const bibliotecaB = await (await fetch(`${base}/api/videos`, {
    headers: { Authorization: `Bearer ${TOKEN_B}` }
  })).json();
  assert.equal(bibliotecaB.sucesso, true);
  assert.deepEqual(bibliotecaB.videos.map(v => v.id), ['video-b-1']);

  // Vídeo de outro usuário não é acessível pelo id do job.
  const videoCruzado = await fetch(`${base}/api/videos/by-job/job-a-1/content`, {
    headers: { Authorization: `Bearer ${TOKEN_B}` }
  });
  assert.equal(videoCruzado.status, 404);
  assert.equal((await videoCruzado.json()).sucesso, false);

  // 9) Validação de voz ocorre antes de qualquer chamada externa de TTS.
  const vozSemTexto = await fetch(`${base}/api/voz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN_A}` },
    body: JSON.stringify({ texto: '   ', voz: 'pt-BR-FranciscaNeural' })
  });
  assert.equal(vozSemTexto.status, 400);
  assert.equal((await vozSemTexto.json()).sucesso, false);

  const vozLonga = await fetch(`${base}/api/voz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN_A}` },
    body: JSON.stringify({ texto: 'a'.repeat(1001), voz: 'pt-BR-FranciscaNeural' })
  });
  assert.equal(vozLonga.status, 400);
  assert.equal((await vozLonga.json()).sucesso, false);
});
