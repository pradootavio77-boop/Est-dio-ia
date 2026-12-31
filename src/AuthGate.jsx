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

    const { data } = supabase.auth.onAuthStateChange((evento, novaSessao) => {
      if (evento === 'PASSWORD_RECOVERY') {
        setModo('nova_senha');
        setMensagem('Digite sua nova senha para concluir a recuperação.');
      }
      setSessao(novaSessao);
      setCarregando(false);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  async function acessar(e) {
    e.preventDefault();
    setEnviando(true);
    setMensagem('');

    try {
      if (modo === 'recuperar') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin
        });
        if (error) throw error;
        setMensagem('Se este e-mail estiver cadastrado, enviamos um link de recuperação.');
      } else if (modo === 'nova_senha') {
        const { error } = await supabase.auth.updateUser({ password: novaSenha });
        if (error) throw error;
        setNovaSenha('');
        setModo('entrar');
        setMensagem('Senha atualizada com sucesso!');
      } else if (modo === 'criar') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password: senha });
        if (error) throw error;
        setMensagem(
          data.session
            ? 'Conta criada com sucesso!'
            : 'Conta criada! Confira seu e-mail para confirmar o cadastro e entrar.'
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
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
      <main className="ms-shell" style={{ display: 'grid', placeItems: 'center' }}>
        <div className="ms-meta">CARREGANDO MOTION STUDIO...</div>
      </main>
    );
  }

  if (modo === 'nova_senha') {
    return (
      <main className="ms-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
        <form onSubmit={acessar} className="ms-card" style={{ width: '100%', maxWidth: 420 }}>
          <div className="ms-brand" style={{ marginBottom: 18 }}>
            <span className="ms-brand-mark">M</span>
            MOTION STUDIO
          </div>
          <h2 className="ms-card-title">Definir nova senha</h2>

          <label className="ms-label">Nova senha</label>
          <input
            type="password"
            required
            minLength={6}
            value={novaSenha}
            onChange={e => setNovaSenha(e.target.value)}
            className="ms-input"
            placeholder="Mínimo de 6 caracteres"
          />

          <button type="submit" disabled={enviando} className="ms-btn ms-btn-primary ms-btn-block">
            {enviando ? 'Salvando...' : 'Salvar nova senha'}
          </button>

          {mensagem && <div className="ms-alert" style={{ marginTop: 14 }}>{mensagem}</div>}
        </form>
      </main>
    );
  }

  if (sessao) {
    return (
      <>
        <div className="ms-auth-bar">
          <span className="ms-meta">{sessao.user.email}</span>
          <button className="ms-pill" onClick={() => supabase.auth.signOut()}>
            Sair
          </button>
        </div>
        <CloudApp userId={sessao.user.id} />
      </>
    );
  }

  return (
    <main className="ms-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <form onSubmit={acessar} className="ms-card" style={{ width: '100%', maxWidth: 420 }}>
        <div className="ms-brand" style={{ marginBottom: 18 }}>
          <span className="ms-brand-mark">M</span>
          MOTION STUDIO
        </div>

        <span className="ms-eyebrow">Estúdio de animação 2D & 3D com IA</span>
        <h2 className="ms-title" style={{ fontSize: 24, marginBottom: 18 }}>
          {modo === 'entrar' ? 'Entrar na conta' : modo === 'criar' ? 'Criar conta' : 'Recuperar senha'}
        </h2>

        <label className="ms-label">E-mail</label>
        <input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          className="ms-input"
          placeholder="voce@estudio.com"
        />

        {modo !== 'recuperar' && (
          <>
            <label className="ms-label">Senha</label>
            <input
              type="password"
              required
              minLength={6}
              value={senha}
              onChange={e => setSenha(e.target.value)}
              className="ms-input"
              placeholder="Mínimo de 6 caracteres"
            />
          </>
        )}

        <button type="submit" disabled={enviando} className="ms-btn ms-btn-primary ms-btn-block">
          {enviando
            ? 'Aguarde...'
            : modo === 'entrar'
              ? 'Entrar no estúdio'
              : modo === 'criar'
                ? 'Criar minha conta'
                : 'Enviar link de recuperação'}
        </button>

        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexDirection: 'column' }}>
          {modo === 'entrar' && (
            <button
              type="button"
              className="ms-btn ms-btn-ghost ms-btn-block"
              onClick={() => { setModo('recuperar'); setMensagem(''); }}
            >
              Esqueci minha senha
            </button>
          )}
          <button
            type="button"
            className="ms-btn ms-btn-secondary ms-btn-block"
            onClick={() => { setModo(modo === 'entrar' ? 'criar' : 'entrar'); setMensagem(''); }}
          >
            {modo === 'entrar' ? 'Ainda não tenho conta' : 'Voltar para entrar'}
          </button>
        </div>

        {mensagem && <div className="ms-alert" style={{ marginTop: 14 }}>{mensagem}</div>}
      </form>
    </main>
  );
}
