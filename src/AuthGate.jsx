import React, { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import CloudApp from './CloudApp.jsx';

export default function AuthGate() {
  const [sessao, setSessao] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [modo, setModo] = useState('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session);
      setCarregando(false);
    });

    const { data } = supabase.auth.onAuthStateChange(
      (evento, novaSessao) => {
        if (evento === 'PASSWORD_RECOVERY') {
          setModo('nova_senha');
          setMensagem('Digite sua nova senha para concluir a recuperação.');
        }
        setSessao(novaSessao);
        setCarregando(false);
      }
    );

    return () => data.subscription.unsubscribe();
  }, []);

  async function acessar(e) {
    e.preventDefault();
    setEnviando(true);
    setMensagem('');

    try {
      if (modo === 'recuperar') {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          { redirectTo: window.location.origin }
        );
        if (error) throw error;
        setMensagem(
          'Se este e-mail estiver cadastrado, enviamos um link de recuperação. Confira sua caixa de entrada e spam.'
        );
      } else if (modo === 'nova_senha') {
        const { error } = await supabase.auth.updateUser({
          password: novaSenha
        });
        if (error) throw error;
        setNovaSenha('');
        setModo('entrar');
        setMensagem('Senha atualizada com sucesso!');
      } else if (modo === 'criar') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha
        });

        if (error) throw error;

        if (!data.session) {
          setMensagem(
            'Conta criada! Confira seu e-mail para confirmar o cadastro e depois entre.'
          );
        } else {
          setMensagem('Conta criada com sucesso!');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha
        });

        if (error) throw error;
      }
    } catch (erro) {
      setMensagem(erro.message || 'Não foi possível acessar.');
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) {
    return (
      <main style={estiloPagina}>
        <h2>Carregando...</h2>
      </main>
    );
  }

  if (modo === 'nova_senha') {
    return (
      <main style={estiloPagina}>
        <form onSubmit={acessar} style={cartao}>
          <h1>🎬 Estúdio IA</h1>
          <h2>Definir nova senha</h2>

          <label>Nova senha</label>
          <input
            type="password"
            required
            minLength={6}
            value={novaSenha}
            onChange={e => setNovaSenha(e.target.value)}
            style={campo}
            placeholder="Mínimo de 6 caracteres"
          />

          <button type="submit" disabled={enviando} style={botao}>
            {enviando ? 'Salvando...' : 'Salvar nova senha'}
          </button>

          {mensagem && <p>{mensagem}</p>}
        </form>
      </main>
    );
  }

  if (sessao) {
    return (
      <>
        <div style={barra}>
          <span>{sessao.user.email}</span>
          <button
            style={botaoSair}
            onClick={() => supabase.auth.signOut()}
          >
            Sair
          </button>
        </div>

        <CloudApp userId={sessao.user.id} />
      </>
    );
  }

  return (
    <main style={estiloPagina}>
      <form onSubmit={acessar} style={cartao}>
        <h1>🎬 Estúdio IA</h1>
        <h2>
          {modo === 'entrar'
            ? 'Entrar na conta'
            : modo === 'criar'
              ? 'Criar conta'
              : 'Recuperar senha'}
        </h2>

        <label>E-mail</label>
        <input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={campo}
          placeholder="Seu e-mail"
        />

        {modo !== 'recuperar' && (
          <>
            <label>Senha</label>
            <input
              type="password"
              required
              minLength={6}
              value={senha}
              onChange={e => setSenha(e.target.value)}
              style={campo}
              placeholder="Mínimo de 6 caracteres"
            />
          </>
        )}

        <button type="submit" disabled={enviando} style={botao}>
          {enviando
            ? 'Aguarde...'
            : modo === 'entrar'
              ? 'Entrar'
              : modo === 'criar'
                ? 'Criar minha conta'
                : 'Enviar link de recuperação'}
        </button>

        {modo === 'entrar' && (
          <button
            type="button"
            style={{ ...botaoSecundario, background: 'transparent', border: '1px solid #394565' }}
            onClick={() => {
              setModo('recuperar');
              setMensagem('');
            }}
          >
            Esqueci minha senha
          </button>
        )}

        <button
          type="button"
          style={botaoSecundario}
          onClick={() => {
            setModo(modo === 'entrar' ? 'criar' : 'entrar');
            setMensagem('');
          }}
        >
          {modo === 'entrar'
            ? 'Ainda não tenho conta'
            : 'Voltar para entrar'}
        </button>

        {mensagem && <p>{mensagem}</p>}
      </form>
    </main>
  );
}

const estiloPagina = {
  minHeight: '100vh',
  background: '#080d1c',
  color: 'white',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 20,
  fontFamily: 'Arial, sans-serif'
};

const cartao = {
  width: '100%',
  maxWidth: 420,
  background: '#18223b',
  padding: 25,
  borderRadius: 16,
  boxSizing: 'border-box'
};

const campo = {
  display: 'block',
  width: '100%',
  padding: 13,
  margin: '8px 0 18px',
  boxSizing: 'border-box',
  borderRadius: 8,
  border: '1px solid #394565',
  background: '#101a30',
  color: 'white',
  fontSize: 16
};

const botao = {
  width: '100%',
  padding: 14,
  border: 0,
  borderRadius: 9,
  background: '#7547ff',
  color: 'white',
  fontWeight: 'bold',
  marginTop: 10
};

const botaoSecundario = {
  ...botao,
  background: '#303c5c'
};

const barra = {
  background: '#18223b',
  color: 'white',
  padding: 10,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  fontFamily: 'Arial'
};

const botaoSair = {
  background: '#b83d55',
  color: 'white',
  border: 0,
  borderRadius: 7,
  padding: 9
};
