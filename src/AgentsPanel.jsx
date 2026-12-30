import React, { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { lerRespostaJson, mensagemDeErro } from './apiUtils.js';

const API_URL = (
  (import.meta.env.VITE_VOICE_API_URL || '').replace(/\/$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : '')
);

const BADGE_STATUS = {
  ativo_local: { label: 'Ativo (local)', bg: '#14532d', cor: '#86efac' },
  ativo_hibrido: { label: 'Ativo (local + IA)', bg: '#1e3a8a', cor: '#93c5fd' },
  parcial_planejamento: { label: 'Parcial (planejamento)', bg: '#713f12', cor: '#fde047' },
  desconhecido: { label: 'Status não informado', bg: '#450a0a', cor: '#fca5a5' }
};

export default function AgentsPanel({
  titulo,
  ideia,
  roteiroProprio,
  genero,
  estiloVisual,
  quantidadeCenas,
  provedorIA,
  voz,
  personagens,
  cenas,
  sceneDurations,
  onAplicarResultado
}) {
  const [agentes, setAgentes] = useState([]);
  const [plano, setPlano] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [usarIA, setUsarIA] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState(false);

  const card = {
    background: '#0d0d0d',
    border: '1px solid #262626',
    borderRadius: 12,
    padding: 16,
    marginBottom: 14
  };

  const botao = {
    padding: '11px 16px',
    border: 0,
    borderRadius: 9,
    background: '#7547ff',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer'
  };

  async function obterToken() {
    const { data } = await supabase.auth.getSession();
    return data?.session?.access_token || '';
  }

  async function carregarCatalogo() {
    if (!API_URL) {
      setErro(true);
      setMensagem('Backend não conectado: defina VITE_VOICE_API_URL na Vercel com a URL do servidor Node/FFmpeg e faça redeploy.');
      return;
    }

    try {
      const resp = await fetch(`${API_URL}/api/agentes`);
      const dados = await lerRespostaJson(resp);
      if (resp.ok && dados.sucesso) {
        setAgentes(dados.agentes || []);
      } else {
        setErro(true);
        setMensagem(mensagemDeErro(dados, resp.status));
      }
    } catch (e) {
      setErro(true);
      setMensagem(e.message || 'Não consegui carregar a lista de agentes do servidor.');
    }
  }

  async function carregarHistorico() {
    if (!API_URL) return;
    try {
      const token = await obterToken();
      if (!token) return;
      const resp = await fetch(`${API_URL}/api/agentes/execucoes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const dados = await lerRespostaJson(resp);
      if (resp.ok && dados.sucesso) {
        setHistorico(dados.execucoes || []);
      }
    } catch {
      // Silencioso no histórico opcional
    }
  }

  useEffect(() => {
    carregarCatalogo();
    carregarHistorico();
  }, []);

  function montarPayload() {
    const modeloOpenRouter =
      provedorIA === 'openrouter'
        ? localStorage.getItem('estudio-modelo-openrouter') || 'openrouter/free'
        : '';

    return {
      title: titulo,
      ideia,
      roteiro: roteiroProprio,
      genero,
      estiloVisual: estiloVisual || '2D animado',
      quantidadeCenas,
      provedor: provedorIA,
      modelo: modeloOpenRouter,
      usarIA,
      voz,
      personagens,
      scenes: cenas,
      sceneDurations,
      reorganizarRoteiro: Boolean(roteiroProprio && !cenas.length)
    };
  }

  async function gerarPlano() {
    if (!API_URL) return;
    setCarregando(true);
    setErro(false);
    setMensagem('Atlas está montando o plano de execução...');

    try {
      const resp = await fetch(`${API_URL}/api/agentes/plano`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(montarPayload())
      });
      const dados = await lerRespostaJson(resp);
      if (!resp.ok || !dados.sucesso) {
        throw new Error(mensagemDeErro(dados, resp.status));
      }
      setPlano(dados.plano);
      setMensagem(
        `Plano pronto: ${dados.plano.totalAgentesAtivosNoPlano} agente(s) em ${dados.plano.ondasParalelas.length} onda(s). Nenhum custo de IA.`
      );
    } catch (e) {
      setErro(true);
      setMensagem(e.message);
    } finally {
      setCarregando(false);
    }
  }

  async function executarEquipe() {
    if (!API_URL) return;

    if (usarIA) {
      const ok = window.confirm(
        `Você ativou execução com IA (${provedorIA}). Isso pode consumir cota ou créditos da sua conta.\n\nDeseja continuar?`
      );
      if (!ok) return;
    }

    setCarregando(true);
    setErro(false);
    setMensagem(
      usarIA
        ? `Atlas executando equipe com IA (${provedorIA})...`
        : 'Atlas executando equipe em modo local (sem custo de IA)...'
    );

    try {
      const token = await obterToken();
      if (!token) {
        throw new Error('Sua sessão expirou. Entre novamente no Estúdio IA.');
      }

      const resp = await fetch(`${API_URL}/api/agentes/executar`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(montarPayload())
      });
      const dados = await lerRespostaJson(resp);
      if (!resp.ok || !dados.sucesso) {
        throw new Error(mensagemDeErro(dados, resp.status));
      }

      setResultado(dados);
      setPlano(dados.plano);
      setMensagem(
        `Execução ${dados.status}: ${dados.etapas?.length || 0} etapa(s) concluída(s) em ${dados.metricas?.tempoTotalMs || 0} ms.`
      );
      await carregarHistorico();
    } catch (e) {
      setErro(true);
      setMensagem(e.message);
    } finally {
      setCarregando(false);
    }
  }

  function baixarArquivo(conteudo, nomeArquivo, tipo) {
    const blob = new Blob([conteudo], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nomeArquivo;
    a.click();
    URL.revokeObjectURL(url);
  }

  const guardiao = resultado?.saidas?.guardiao;
  const legenda = resultado?.saidas?.legenda;

  return (
    <section style={{ maxWidth: 960, margin: 'auto' }}>
      <h2>🤖 Equipe dos 12 Agentes (Atlas)</h2>
      <p style={{ color: '#b8c4df' }}>
        Cada agente executa tarefas reais e declara com transparência o que é local,
        o que usa IA e o que ainda está apenas em planejamento (como síntese externa de música/SFX).
      </p>

      <div style={card}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginBottom: 12 }}>
          <input
            type="checkbox"
            checked={usarIA}
            onChange={e => setUsarIA(e.target.checked)}
          />
          <span>
            Usar provedor de IA configurado (<strong>{provedorIA}</strong>) para estruturar/enriquecer
            {provedorIA === 'ollama' ? ' (servidor próprio)' : ' (pode consumir cota/créditos)'}
          </span>
        </label>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button style={{ ...botao, background: '#303c5c' }} disabled={carregando} onClick={gerarPlano}>
            🧭 Planejar com Atlas (grátis)
          </button>
          <button style={{ ...botao, background: '#168b73' }} disabled={carregando} onClick={executarEquipe}>
            {carregando ? 'Executando...' : '▶️ Executar equipe agora'}
          </button>
        </div>

        {mensagem && (
          <p style={{ marginTop: 12, color: erro ? '#fca5a5' : '#86efac' }}>
            {mensagem}
          </p>
        )}
      </div>

      {plano && (
        <div style={card}>
          <h3>Plano do Atlas ({plano.totalAgentesAtivosNoPlano}/{plano.totalAgentesCatalogo} agentes)</h3>
          <p style={{ color: '#aab4d0', fontSize: 13 }}>
            Ignorados neste pedido: {plano.agentesIgnorados.length ? plano.agentesIgnorados.join(', ') : 'nenhum'}
          </p>
          {plano.resumoOndas?.map(onda => (
            <div key={onda.onda} style={{ marginTop: 8, padding: 10, background: '#141414', borderRadius: 8 }}>
              <strong>Onda {onda.onda} {onda.paralelo ? '(paralela)' : '(sequencial)'}:</strong>{' '}
              {onda.agentes.map(a => a.nome).join(' • ')}
            </div>
          ))}
        </div>
      )}

      {resultado && (
        <div style={card}>
          <h3>Resultado da execução ({resultado.status})</h3>
          <p style={{ color: '#aab4d0', fontSize: 13 }}>
            Modo: {resultado.modo} • Chamadas de IA: {resultado.metricas?.chamadasIA}/{resultado.metricas?.maxChamadasIA}
            {resultado.metricas?.tokensTotal ? ` • ${resultado.metricas.tokensTotal} tokens` : ''}
            {resultado.metricas?.custoUsdInformado ? ` • US$ ${resultado.metricas.custoUsd.toFixed(5)}` : ''}
            {' '}• Tempo: {resultado.metricas?.tempoTotalMs} ms
          </p>

          {guardiao && (
            <div style={{ padding: 12, background: '#141414', borderRadius: 8, marginBottom: 12 }}>
              <strong>🛡️ Guardião: nota {guardiao.pontuacao}/100 ({guardiao.aprovado ? 'Aprovado' : 'Atenção'})</strong>
              {guardiao.erros?.map((er, idx) => (
                <p key={`e-${idx}`} style={{ color: '#fca5a5', margin: '4px 0' }}>• Erro: {er}</p>
              ))}
              {guardiao.avisos?.map((av, idx) => (
                <p key={`a-${idx}`} style={{ color: '#fde047', margin: '4px 0' }}>• Aviso: {av}</p>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
            {resultado.scenes?.length > 0 && onAplicarResultado && (
              <button
                style={botao}
                onClick={() => onAplicarResultado(resultado)}
              >
                ✅ Aplicar cenas e direção ao projeto
              </button>
            )}
            {legenda?.srt && (
              <button
                style={{ ...botao, background: '#0e7490' }}
                onClick={() => baixarArquivo(legenda.srt, `${(resultado.title || 'legendas').replace(/\s+/g, '-')}.srt`, 'text/plain;charset=utf-8')}
              >
                ⬇️ Baixar legendas SRT
              </button>
            )}
            {legenda?.vtt && (
              <button
                style={{ ...botao, background: '#0f766e' }}
                onClick={() => baixarArquivo(legenda.vtt, `${(resultado.title || 'legendas').replace(/\s+/g, '-')}.vtt`, 'text/vtt;charset=utf-8')}
              >
                ⬇️ Baixar legendas VTT
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gap: 8 }}>
            {resultado.etapas?.map(et => (
              <div key={et.agenteId} style={{ background: '#141414', padding: 10, borderRadius: 8 }}>
                <strong>{et.nome}</strong> ({et.modo} • {et.tentativas}x • {et.duracaoMs} ms){' '}
                <span style={{ color: et.status === 'concluido' ? '#86efac' : '#fca5a5' }}>
                  [{et.status}]
                </span>
                <div style={{ color: '#cbd5e1', fontSize: 13 }}>{et.erro || et.resumo}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <h3>Catálogo dos 12 agentes</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12 }}>
        {agentes.map(ag => {
          const badge = BADGE_STATUS[ag.statusImplementacao] || BADGE_STATUS.desconhecido;
          return (
            <article key={ag.id} style={{ ...card, marginBottom: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <h4 style={{ margin: 0 }}>{ag.nome}</h4>
                <span style={{
                  fontSize: 11,
                  padding: '3px 8px',
                  borderRadius: 99,
                  background: badge.bg,
                  color: badge.cor
                }}>
                  {badge.label}
                </span>
              </div>
              <p style={{ fontSize: 13, color: '#93c5fd', margin: '6px 0' }}>{ag.papel}</p>
              <p style={{ fontSize: 13, color: '#cbd5e1', margin: 0 }}>{ag.descricao}</p>
              {ag.dependencias?.length > 0 && (
                <p style={{ fontSize: 11, color: '#94a3b8', marginTop: 8 }}>
                  Depende de: {ag.dependencias.join(', ')}
                </p>
              )}
            </article>
          );
        })}
      </div>

      {historico.length > 0 && (
        <div style={{ ...card, marginTop: 18 }}>
          <h3>Histórico recente</h3>
          {historico.slice(0, 6).map(item => (
            <p key={item.id} style={{ fontSize: 13, color: '#cbd5e1', margin: '6px 0' }}>
              • <strong>{item.titulo}</strong> — {item.status} ({item.modo}) —{' '}
              {new Date(item.criado_em).toLocaleString('pt-BR')}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
