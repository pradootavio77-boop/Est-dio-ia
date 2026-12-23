import React, { useEffect, useState } from 'react';
import { supabase } from './supabase.js';

const API_URL = (import.meta.env.VITE_VOICE_API_URL || '').replace(/\/$/, '');

const PROVEDORES = [
  { id: 'openai', nome: 'OpenAI', detalhe: 'GPT' },
  { id: 'anthropic', nome: 'Anthropic', detalhe: 'Claude' },
  { id: 'gemini', nome: 'Google Gemini', detalhe: 'Gemini' },
  { id: 'xai', nome: 'xAI', detalhe: 'Grok' },
  { id: 'deepseek', nome: 'DeepSeek', detalhe: 'DeepSeek' },
  { id: 'mistral', nome: 'Mistral AI', detalhe: 'Mistral' },
  { id: 'groq', nome: 'Groq', detalhe: 'Modelos rápidos' },
  { id: 'openrouter', nome: 'OpenRouter', detalhe: 'Vários modelos' }
];

export default function AIConnections() {
  const [conexoes, setConexoes] = useState([]);
  const [provedor, setProvedor] = useState('openai');
  const [apiKey, setApiKey] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState(false);

  async function obterToken() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data?.session?.access_token) {
      throw new Error('Sua sessão expirou. Entre novamente no Estúdio IA.');
    }

    return data.session.access_token;
  }

  async function requisicao(url, opcoes = {}) {
    if (!API_URL) {
      throw new Error('Endereço do servidor não configurado.');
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

    const dados = await resposta.json();

    if (!resposta.ok || !dados.sucesso) {
      throw new Error(dados.mensagem || 'Não foi possível completar a operação.');
    }

    return dados;
  }

  async function carregarConexoes() {
    try {
      setCarregando(true);
      setErro(false);
      setMensagem('');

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
    carregarConexoes();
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
      setMensagem(dados.mensagem || 'Conexão salva.');
      await carregarConexoes();
    } catch (e) {
      setErro(true);
      setMensagem(e.message);
    } finally {
      setSalvando(false);
    }
  }  async function removerConexao(id) {
    const nome = PROVEDORES.find(p => p.id === id)?.nome || id;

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

      setMensagem(dados.mensagem || 'Conexão removida.');
      await carregarConexoes();
    } catch (e) {
      setErro(true);
      setMensagem(e.message);
    }
  }

  const conectado = id => conexoes.some(c => c.provider === id);

  return (
    <main style={{
      width: '100%',
      maxWidth: 850,
      margin: '0 auto',
      padding: 20,
      color: '#f5f5f5',
      boxSizing: 'border-box'
    }}>
      <h1 style={{ fontSize: 27, marginBottom: 8 }}>
        Central de conexões de IA
      </h1>

      <p style={{ color: '#aaa', lineHeight: 1.6 }}>
        Conecte suas próprias contas de inteligência artificial.
        Suas chaves ficam protegidas no servidor do Estúdio IA.
      </p>

      <section style={{
        background: '#171717',
        border: '1px solid #333',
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
            style={{
              width: '100%',
              padding: 13,
              borderRadius: 9,
              border: '1px solid #444',
              background: '#242424',
              color: 'white',
              marginBottom: 16
            }}
          >
            {PROVEDORES.map(p => (
              <option key={p.id} value={p.id}>
                {p.nome} — {p.detalhe}
              </option>
            ))}
          </select>

          <label style={{ display: 'block', marginBottom: 8 }}>
            Sua chave de API
          </label>

          <input
            type="password"
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            placeholder="Cole sua chave de API aqui"
            autoComplete="off"
            style={{
              width: '100%',
              padding: 13,
              boxSizing: 'border-box',
              borderRadius: 9,
              border: '1px solid #444',
              background: '#242424',
              color: 'white',
              marginBottom: 15
            }}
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
          color: '#fff'
        }}>
          {mensagem}
        </div>
      )}

      <section style={{ marginTop: 25 }}>
        <h2 style={{ fontSize: 20 }}>Suas conexões</h2>

        {carregando ? (
          <p style={{ color: '#aaa' }}>Carregando conexões...</p>
        ) : conexoes.length === 0 ? (
          <p style={{ color: '#aaa' }}>
            Nenhuma IA conectada ainda. Adicione sua primeira conexão acima.
          </p>
        ) : (
          conexoes.map(c => {
            const info = PROVEDORES.find(p => p.id === c.provider);

            return (
              <div
                key={c.provider}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                  background: '#171717',
                  border: '1px solid #333',
                  borderRadius: 12,
                  padding: 15,
                  marginBottom: 12
                }}
              >
                <div>
                  <strong>
                    {info?.nome || c.provider}
                  </strong>

                  <div style={{
                    color: '#8ed9a8',
                    fontSize: 13,
                    marginTop: 5
                  }}>
                    ● Conectado
                  </div>

                  <div style={{
                    color: '#999',
                    fontSize: 12,
                    marginTop: 5
                  }}>
                    Chave protegida: {c.chaveMascarada}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => removerConexao(c.provider)}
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
              </div>
            );
          })
        )}
      </section>

      <p style={{
        color: '#888',
        fontSize: 12,
        lineHeight: 1.6,
        marginTop: 25
      }}>
        Segurança: as chaves não são exibidas novamente nesta tela.
        A conexão é vinculada à sua conta autenticada.
      </p>
    </main>
  );
}
