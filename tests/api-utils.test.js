import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MENSAGEM_RESPOSTA_HTML,
  pareceHtml,
  mensagemDeErro,
  lerRespostaJson,
  validarTipoMidia
} from '../src/apiUtils.js';

test('pareceHtml identifica HTML por content-type ou conteúdo', () => {
  assert.equal(pareceHtml('<!DOCTYPE html><html></html>', 'text/html; charset=utf-8'), true);
  assert.equal(pareceHtml('  <html><body>oi</body></html>', ''), true);
  assert.equal(pareceHtml('{"sucesso":true}', 'application/json'), false);
  assert.equal(pareceHtml('texto simples', 'text/plain'), false);
});

test('lerRespostaJson devolve JSON e explica quando recebe HTML', async () => {
  const ok = await lerRespostaJson(new Response(JSON.stringify({ sucesso: true, valor: 1 }), {
    status: 200,
    headers: { 'content-type': 'application/json' }
  }));
  assert.deepEqual(ok, { sucesso: true, valor: 1 });

  const vazio = await lerRespostaJson(new Response(null, { status: 204 }));
  assert.deepEqual(vazio, {});

  await assert.rejects(
    () => lerRespostaJson(new Response('<!doctype html><html><body>SPA</body></html>', {
      status: 200,
      headers: { 'content-type': 'text/html' }
    })),
    erro => erro.message === MENSAGEM_RESPOSTA_HTML
  );

  await assert.rejects(
    () => lerRespostaJson(new Response('<html>sem header</html>', { status: 200 })),
    erro => erro.message === MENSAGEM_RESPOSTA_HTML
  );

  await assert.rejects(
    () => lerRespostaJson(new Response('resposta quebrada', {
      status: 502,
      headers: { 'content-type': 'text/plain' }
    })),
    /formato inesperado/i
  );
});

test('mensagemDeErro prioriza a mensagem do backend e traduz códigos comuns', () => {
  assert.equal(mensagemDeErro({ mensagem: 'Roteiro inválido.' }, 400), 'Roteiro inválido.');
  assert.equal(mensagemDeErro({ error: { message: 'Chave expirada.' } }, 502), 'Chave expirada.');
  assert.equal(mensagemDeErro({ erro: 'Sem permissão.' }, 403), 'Sem permissão.');
  assert.match(mensagemDeErro({}, 401), /sessão expirou/i);
  assert.match(mensagemDeErro(null, 404), /não encontrado/i);
  assert.match(mensagemDeErro({}, 429), /aguarde/i);
  assert.match(mensagemDeErro({}, 503), /erro interno/i);
  assert.match(mensagemDeErro({}, 418), /HTTP 418/);
});

test('validarTipoMidia rejeita HTML e aceita áudio/vídeo ou octet-stream', () => {
  validarTipoMidia(new Response('x', { headers: { 'content-type': 'audio/mpeg' } }), 'audio');
  validarTipoMidia(new Response('x', { headers: { 'content-type': 'video/mp4' } }), 'video');
  validarTipoMidia(new Response('x', { headers: { 'content-type': 'application/octet-stream' } }), 'video');

  assert.throws(
    () => validarTipoMidia(new Response('<html></html>', { headers: { 'content-type': 'text/html' } }), 'video'),
    erro => erro.message === MENSAGEM_RESPOSTA_HTML
  );
  assert.throws(
    () => validarTipoMidia(new Response('{}', { headers: { 'content-type': 'application/json' } }), 'audio'),
    /não retornou um arquivo audio válido/i
  );
});
