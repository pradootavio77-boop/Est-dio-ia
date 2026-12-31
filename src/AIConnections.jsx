import React, { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import { lerRespostaJson, mensagemDeErro } from './apiUtils.js';

const API_URL = (
  (import.meta.env.VITE_VOICE_API_URL || '').replace(/\/$/, '') ||
  (typeof window !== 'undefined' ? window.location.origin : '')
);

const PROVEDORES_FALLBACK = [
  {
    id: 'gemini',
    nome: 'Google Gemini',
    detalhe: 'Google AI Studio',
    modeloPadrao: 'gemini-3.5-flash-lite',
    capacidades: { texto: true, imagem: true, video: false },
    gratuitoDisponivel: true,
    observacaoCusto:
      'Faixa gratuita com limites no Google AI Studio; imagens e uso acima do limite podem gerar cobrança.'
  },
  {
    id: 'openrouter',
    nome: 'OpenRouter',
    detalhe: 'Vários modelos',
    modeloPadrao: 'openrouter/free',
    capacidades: { texto: true, imagem: false, video: false },
    gratuitoDisponivel: true,
    observacaoCusto:
      'Oferece modelos gratuitos (:free) com limite; modelos pagos debitam créditos da sua conta.'
  },
  {
    id: 'anthropic',
    nome: 'Anthropic',
    detalhe: 'Claude',
    modeloPadrao: 'claude-sonnet-4-20250514',
    capacidades: { texto: true, imagem: false, video: false },
    gratuitoDisponivel: false,
    observacaoCusto: 'API paga por uso de tokens na sua conta Anthropic.'
  },
  {
    id: 'openai',
    nome: 'OpenAI',
    detalhe: 'GPT',
    modeloPadrao: 'gpt-4o-mini',
    capacidades: { texto: true, imagem: false, video: false },
    gratuitoDisponivel: false,
    observacaoCusto: 'API paga por uso de tokens na sua conta OpenAI.'
  },
  {
    id: 'groq',
    nome: 'Groq',
    detalhe: 'Modelos rápidos',
    modeloPadrao: 'llama-3.3-70b-versatile',
    capacidades: { texto: true, imagem: false, video: false },
    gratuitoDisponivel: true,
    observacaoCusto: 'Possui faixa gratuita com limites de taxa.'
  },
  {
    id: 'mistral',
    nome: 'Mistral AI',
    detalhe: 'Mistral',
    modeloPadrao: 'mistral-small-latest',
    capacidades: { texto: true, imagem: false, video: false },
    gratuitoDisponivel: false,
    observacaoCusto: 'Consulte a cota e cobrança da sua conta Mistral AI.'
  },
  {
    id: 'deepseek',
    nome: 'DeepSeek',
    detalhe: 'DeepSeek',
    modeloPadrao: 'deepseek-chat',
    capacidades: { texto: true, imagem: false, video: false },
    gratuitoDisponivel: false,
    observacaoCusto: 'API paga por uso de tokens na sua conta DeepSeek.'
  },
  {
    id: 'xai',
    nome: 'xAI',
    detalhe: 'Grok',
    modeloPadrao: 'grok-2-latest',
    capacidades: { texto: true, imagem: false, video: false },
    gratuitoDisponivel: false,
    observacaoCusto: 'API paga por uso de tokens na sua conta xAI.'
  }
];

function formatarUsd(valor) {
  if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) {
    return 'não informado';
  }
  return `US$ ${Number(valor).toFixed(4)}`;
}

export default function AIConnections() {
  const [catalogo, setCatalogo] = useState(PROVEDORES_FALLBACK);
  const [conexoes, setConexoes] = useState([]);
  const [provedor, setProvedor] = useState('gemini');
  const [apiKey, setApiKey] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [testando, setTestando] = useState('');
  const [resultadosTeste, setResultadosTeste] = useState({});
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState(false);

  const [modelosOR, setModelosOR] = useState([]);
  const [carregandoOR, setCarregandoOR] = useState(false);
  const [somenteGratuitos, setSomenteGratuitos] = useState(true);
  const [buscaModelo, setBuscaModelo] = useState('');
  const [modeloORSelecionado, setModeloORSelecionado] = useState(
    () => localStorage.getItem('estudio-modelo-openrouter') || 'openrouter/free'
  );

  async function obterToken() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data?.session?.access_token) {
      throw new Error('Sua sessão expirou. Entre novamente no Estúdio IA.');
    }

    return data.session.access_token;
  }

  async function requisicao(url, opcoes = {}) {
    if (!API_URL) {
      throw new Error('Endereço do servidor não configurado (VITE_VOICE_API_URL).');
    }

    const token = await obterToken();

    const resposta = await fetch(`${API_URL}${url}`, {
      ...opcoes,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(opcoes.headers || {})
      }
    });

    const dados = await lerRespostaJson(resposta);

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(mensagemDeErro(dados, resposta.status));
    }

    return dados;
  }

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro(false);
      setMensagem('');

      if (API_URL) {
        try {
          const respCat = await fetch(`${API_URL}/api/ia/provedores`);
          if (respCat.ok) {
            const dadosCat = await lerRespostaJson(respCat);
            if (Array.isArray(dadosCat.provedores) && dadosCat.provedores.length) {
              setCatalogo(dadosCat.provedores);
            }
          }
        } catch {
          // Mantém fallback local se endpoint novo ainda não estiver publicado
        }
      }

      const dados = await requisicao('/api/ia/conexoes');
      setConexoes(dados.conexoes || []);
    } catch (e) {
      setErro(true);
      setMensagem(e.message);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  async function salvarConexao(e) {
    e.preventDefault();

    if (!apiKey.trim()) {
      setErro(true);
      setMensagem('Digite a chave de API antes de salvar.');
      return;
    }

    try {
      setSalvando(true);
      setErro(false);
      setMensagem('');

      const dados = await requisicao('/api/ia/conexoes', {
        method: 'POST',
        body: JSON.stringify({
          provider: provedor,
          apiKey: apiKey.trim()
        })
      });

      setApiKey('');
      setResultadosTeste(atual => {
        const copia = { ...atual };
        delete copia[provedor];
        return copia;
      });
      setMensagem(dados.mensagem || 'Conexão salva.');
      await carregarDados();
    } catch (e) {
      setErro(true);
      setMensagem(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function testarConexao(id) {
    try {
      setTestando(id);
      setErro(false);
      setMensagem('');

      const dados = await requisicao('/api/ia/testar-conexao', {
        method: 'POST',
        body: JSON.stringify({ provider: id })
      });

      setResultadosTeste(atual => ({
        ...atual,
        [id]: { ok: true, ...dados }
      }));
      setMensagem(dados.mensagem || 'Conexão validada!');
    } catch (e) {
      setResultadosTeste(atual => ({
        ...atual,
        [id]: { ok: false, mensagem: e.message }
      }));
      setErro(true);
      setMensagem(e.message);
    } finally {
      setTestando('');
    }
  }

  async function removerConexao(id) {
    const nome = catalogo.find(p => p.id === id)?.nome || id;

    if (!window.confirm(`Deseja remover a conexão com ${nome}?`)) {
      return;
    }

    try {
      setErro(false);
      setMensagem('');

      const dados = await requisicao(
        `/api/ia/conexoes/${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );

      setResultadosTeste(atual => {
        const copia = { ...atual };
        delete copia[id];
        return copia;
      });
      setMensagem(dados.mensagem || 'Conexão removida.');
      await carregarDados();
    } catch (e) {
      setErro(true);
      setMensagem(e.message);
    }
  }

  async function carregarModelosOpenRouter() {
    try {
      setCarregandoOR(true);
      setErro(false);
      setMensagem('');

      const dados = await requisicao('/api/ia/openrouter/modelos');
      setModelosOR(dados.modelos || []);
      setMensagem(
        `${dados.total || 0} modelo(s) carregado(s) do OpenRouter (${dados.totalGratuitos || 0} gratuito(s)).`
      );
    } catch (e) {
      setErro(true);
      setMensagem(e.message);
    } finally {
      setCarregandoOR(false);
    }
  }

  function escolherModeloOpenRouter(modeloId) {
    setModeloORSelecionado(modeloId);
    localStorage.setItem('estudio-modelo-openrouter', modeloId);
    setErro(false);
    setMensagem(`Modelo OpenRouter selecionado: ${modeloId}`);
  }

  const infoSelecionado = catalogo.find(p => p.id === provedor);
  const conexaoPorId = id => conexoes.find(c => c.provider === id);

  const modelosFiltrados = modelosOR
    .filter(m => (somenteGratuitos ? m.gratuito : true))
    .filter(m => {
      const q = buscaModelo.trim().toLowerCase();
      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        m.nome.toLowerCase().includes(q)
      );
    })
    .slice(0, 40);

  return (
    <main style={{
      width: '100%',
      maxWidth: 880,
      margin: '0 auto',
      padding: 20,
      color: '#f5f5f5',
      boxSizing: 'border-box'
    }}>
      <h1 style={{ fontSize: 27, marginBottom: 8 }}>
        Central de conexões de IA
      </h1>

      <p style={{ color: '#b8c4df', lineHeight: 1.6 }}>
        Conecte suas próprias contas de inteligência artificial.
        Suas chaves ficam criptografadas no servidor e nunca aparecem por inteiro nesta tela.
      </p>

      <section style={{
        background: '#18223b',
        border: '1px solid #394565',
        borderRadius: 14,
        padding: 18,
        marginTop: 22
      }}>
        <h2 style={{ fontSize: 19, marginTop: 0 }}>
          Adicionar ou atualizar conexão
        </h2>

        <form onSubmit={salvarConexao}>
          <label style={{ display: 'block', marginBottom: 8 }}>
            Provedor de IA
          </label>

          <select
            value={provedor}
            onChange={e => setProvedor(e.target.value)}
            style={campo}
          >
            {catalogo
              .filter(p => p.exigeChaveCliente !== false)
              .map(p => (
                <option key={p.id} value={p.id}>
                  {p.nome} — {p.detalhe}
                </option>
              ))}
          </select>

          {infoSelecionado && (
            <p style={{ color: '#f5d58a', fontSize: 13, marginTop: -6, marginBottom: 14, lineHeight: 1.5 }}>
              {infoSelecionado.observacaoCusto}
            </p>
          )}

          <label style={{ display: 'block', marginBottom: 8 }}>
            Sua chave de API
          </label>

          <input
            type="password"
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            placeholder="Cole sua chave de API aqui"
            autoComplete="off"
            style={campo}
          />

          <button
            type="submit"
            disabled={salvando}
            style={{
              width: '100%',
              padding: 14,
              border: 0,
              borderRadius: 9,
              background: salvando ? '#555' : '#635bff',
              color: 'white',
              fontWeight: 'bold',
              cursor: salvando ? 'wait' : 'pointer'
            }}
          >
            {salvando ? 'Salvando com segurança...' : 'Salvar conexão'}
          </button>
        </form>
      </section>

      {mensagem && (
        <div style={{
          marginTop: 16,
          padding: 13,
          borderRadius: 9,
          background: erro ? '#512323' : '#193b2a',
          color: '#fff',
          overflowWrap: 'anywhere'
        }}>
          {mensagem}
        </div>
      )}

      <section style={{ marginTop: 25 }}>
        <h2 style={{ fontSize: 20 }}>Provedores e status</h2>

        {carregando ? (
          <p style={{ color: '#b8c4df' }}>Carregando conexões...</p>
        ) : (
          catalogo.map(info => {
            const c = conexaoPorId(info.id);
            const teste = resultadosTeste[info.id];
            const servidorProprio = info.exigeChaveCliente === false;
            const conectadoEfetivo = servidorProprio
              ? Boolean(info.configuradoNoServidor)
              : Boolean(c);

            return (
              <div
                key={info.id}
                style={{
                  background: '#18223b',
                  border: `1px solid ${conectadoEfetivo ? '#2f855a' : '#394565'}`,
                  borderRadius: 12,
                  padding: 15,
                  marginBottom: 12
                }}
              >
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap'
                }}>
                  <div>
                    <strong>{info.nome}</strong>{' '}
                    <span style={{ color: '#9aa8c7', fontSize: 13 }}>
                      ({info.detalhe})
                    </span>

                    <div style={{
                      color: conectadoEfetivo ? '#8ed9a8' : '#b8c4df',
                      fontSize: 13,
                      marginTop: 5
                    }}>
                      {servidorProprio
                        ? (info.configuradoNoServidor
                            ? `● Configurado no servidor (modelo padrão: ${info.modeloPadrao})`
                            : '○ Não configurado no servidor (defina OLLAMA_BASE_URL)')
                        : (c ? `● Conectado (${c.chaveMascarada})` : '○ Desconectado')}
                    </div>

                    <div style={{ color: '#b8c4df', fontSize: 12, marginTop: 6 }}>
                      Capacidades: Texto {info.capacidades?.texto ? '✓' : '—'} • Imagem {info.capacidades?.imagem ? '✓' : '—'} • Vídeo {info.capacidades?.video ? '✓' : 'não suportado'}
                    </div>

                    <div style={{ color: '#f5d58a', fontSize: 12, marginTop: 4 }}>
                      {servidorProprio
                        ? 'Sem chave exigida do cliente (infraestrutura própria)'
                        : (info.gratuitoDisponivel ? 'Possui opção gratuita (com limites)' : 'Uso pago na sua conta')}
                    </div>
                  </div>

                  {conectadoEfetivo && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={testando === info.id}
                        onClick={() => testarConexao(info.id)}
                        style={{
                          padding: '10px 14px',
                          border: 0,
                          borderRadius: 8,
                          background: '#168b73',
                          color: '#fff',
                          cursor: testando === info.id ? 'wait' : 'pointer'
                        }}
                      >
                        {testando === info.id ? 'Testando...' : 'Testar (grátis)'}
                      </button>

                      {!servidorProprio && c && (
                        <button
                          type="button"
                          onClick={() => removerConexao(info.id)}
                          style={{
                            padding: '10px 14px',
                            border: '1px solid #8d4444',
                            borderRadius: 8,
                            background: '#351c1c',
                            color: '#ffaaaa',
                            cursor: 'pointer'
                          }}
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {teste && (
                  <div style={{
                    marginTop: 10,
                    padding: 10,
                    borderRadius: 8,
                    background: teste.ok ? '#122f24' : '#3b1c1c',
                    fontSize: 13
                  }}>
                    <div>{teste.mensagem}</div>
                    {teste.limites && (
                      <div style={{ color: '#cbd5e1', marginTop: 4 }}>
                        Uso: {formatarUsd(teste.limites.usoUsd)} • Limite: {formatarUsd(teste.limites.limiteUsd)} • Restante: {formatarUsd(teste.limites.limiteRestanteUsd)}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {conexaoPorId('openrouter') && (
        <section style={{
          background: '#18223b',
          border: '1px solid #394565',
          borderRadius: 14,
          padding: 18,
          marginTop: 22
        }}>
          <h2 style={{ fontSize: 19, marginTop: 0 }}>
            Modelos do OpenRouter
          </h2>
          <p style={{ color: '#b8c4df', fontSize: 13 }}>
            Modelo ativo para roteiros: <strong>{modeloORSelecionado}</strong>
          </p>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
            <button
              type="button"
              onClick={carregarModelosOpenRouter}
              disabled={carregandoOR}
              style={{
                padding: '11px 15px',
                border: 0,
                borderRadius: 8,
                background: '#635bff',
                color: '#fff',
                fontWeight: 'bold',
                cursor: carregandoOR ? 'wait' : 'pointer'
              }}
            >
              {carregandoOR ? 'Consultando...' : 'Consultar modelos reais'}
            </button>

            <button
              type="button"
              onClick={() => escolherModeloOpenRouter('openrouter/free')}
              style={{
                padding: '11px 15px',
                border: '1px solid #394565',
                borderRadius: 8,
                background: '#101a35',
                color: '#fff',
                cursor: 'pointer'
              }}
            >
              Usar openrouter/free
            </button>
          </div>

          {modelosOR.length > 0 && (
            <>
              <input
                value={buscaModelo}
                onChange={e => setBuscaModelo(e.target.value)}
                placeholder="Buscar modelo por nome ou id..."
                style={campo}
              />

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: 14 }}>
                <input
                  type="checkbox"
                  checked={somenteGratuitos}
                  onChange={e => setSomenteGratuitos(e.target.checked)}
                />
                Mostrar somente modelos gratuitos
              </label>

              <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                {modelosFiltrados.map(m => (
                  <div
                    key={m.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      flexWrap: 'wrap',
                      padding: 10,
                      marginBottom: 8,
                      borderRadius: 8,
                      background: '#101a35',
                      border: `1px solid ${modeloORSelecionado === m.id ? '#635bff' : '#2c3957'}`
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 'bold', fontSize: 13 }}>{m.nome}</div>
                      <div style={{ color: '#9aa8c7', fontSize: 12, overflowWrap: 'anywhere' }}>
                        {m.id} • {m.gratuito ? 'Gratuito (com limites)' : `Entrada: US$ ${m.precoEntradaPorMilhaoUsd ?? '?'}/1M • Saída: US$ ${m.precoSaidaPorMilhaoUsd ?? '?'}/1M`}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => escolherModeloOpenRouter(m.id)}
                      style={{
                        padding: '8px 12px',
                        border: 0,
                        borderRadius: 7,
                        background: modeloORSelecionado === m.id ? '#168b73' : '#2f3d5e',
                        color: '#fff',
                        cursor: 'pointer'
                      }}
                    >
                      {modeloORSelecionado === m.id ? 'Selecionado' : 'Usar'}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      <p style={{
        color: '#9aa8c7',
        fontSize: 12,
        lineHeight: 1.6,
        marginTop: 25
      }}>
        Segurança: nenhuma chave é exibida novamente nesta tela.
        Testes de conexão usam apenas consulta de metadados/modelos (sem cobrança por geração).
      </p>
    </main>
  );
}

const campo = {
  width: '100%',
  padding: 13,
  boxSizing: 'border-box',
  borderRadius: 9,
  border: '1px solid #465477',
  background: '#101a35',
  color: 'white',
  marginBottom: 14
};
