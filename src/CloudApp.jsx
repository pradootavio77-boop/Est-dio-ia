import React, { useEffect, useState } from 'react';
import { supabase } from './supabase.js';
import App from './App.jsx';

export default function CloudApp({ userId }) {
  const [pronto, setPronto] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;

    async function iniciar() {
      try {
        const { data, error } = await supabase
          .from('personagens')
          .select('id, dados')
          .eq('user_id', userId);

        if (error) throw error;

        const chaveCache = `estudio-personagens:${userId}`;

        const locais = JSON.parse(
          localStorage.getItem(chaveCache) || '[]'
        );

        const remotos = (data || []).map(item => ({
          ...item.dados,
          id: item.id
        }));

        const combinados = new Map();

        remotos.forEach(p => combinados.set(String(p.id), p));
        (Array.isArray(locais) ? locais : []).forEach(p => combinados.set(String(p.id), p));

        const personagens = Array.from(combinados.values());

        localStorage.setItem(
          chaveCache,
          JSON.stringify(personagens)
        );

        if (personagens.length) {
          const registros = personagens.map(personagem => ({
            id: String(personagem.id),
            user_id: userId,
            dados: personagem
          }));

          const { error: erroSalvar } = await supabase
            .from('personagens')
            .upsert(registros, { onConflict: 'id' });

          if (erroSalvar) throw erroSalvar;
        }

        const idsConhecidos = new Set(
          personagens.map(personagem => String(personagem.id))
        );

        const setItemOriginal = Storage.prototype.setItem;

        Storage.prototype.setItem = function (chave, valor) {
          setItemOriginal.call(this, chave, valor);

          if (
            chave === chaveCache &&
            this === window.localStorage
          ) {
            try {
              const lista = JSON.parse(valor || '[]');
              const listaSegura = Array.isArray(lista) ? lista : [];
              const idsAtuais = new Set(
                listaSegura.map(personagem => String(personagem.id))
              );

              const idsRemovidos = Array.from(idsConhecidos).filter(
                id => !idsAtuais.has(id)
              );

              const registros = listaSegura.map(personagem => ({
                id: String(personagem.id),
                user_id: userId,
                dados: personagem
              }));

              idsConhecidos.clear();
              idsAtuais.forEach(id => idsConhecidos.add(id));

              if (registros.length) {
                supabase
                  .from('personagens')
                  .upsert(registros, { onConflict: 'id' })
                  .then(({ error }) => {
                    if (error) console.error(
                      'Erro ao sincronizar personagens:',
                      error
                    );
                  });
              }

              if (idsRemovidos.length) {
                supabase
                  .from('personagens')
                  .delete()
                  .eq('user_id', userId)
                  .in('id', idsRemovidos)
                  .then(({ error }) => {
                    if (error) console.error(
                      'Erro ao remover personagens na nuvem:',
                      error
                    );
                  });
              }
            } catch (erro) {
              console.error('Erro na sincronização:', erro);
            }
          }
        };

        window.__restaurarStorageEstudio = () => {
          Storage.prototype.setItem = setItemOriginal;
        };

        if (ativo) setPronto(true);
      } catch (erro) {
        console.error(erro);
        if (ativo) {
          setErro(
            'Não consegui conectar seus personagens à nuvem: ' +
            erro.message
          );
        }
      }
    }

    iniciar();

    return () => {
      ativo = false;
      window.__restaurarStorageEstudio?.();
    };
  }, [userId]);

  if (erro) {
    return (
      <main style={{
        background: '#080d1c',
        color: 'white',
        minHeight: '100vh',
        padding: 25
      }}>
        <h2>Erro ao carregar seus dados</h2>
        <p>{erro}</p>
        <button onClick={() => window.location.reload()}>
          Tentar novamente
        </button>
      </main>
    );
  }

  if (!pronto) {
    return (
      <main style={{
        background: '#080d1c',
        color: 'white',
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center'
      }}>
        <h2>Carregando seus personagens...</h2>
      </main>
    );
  }

  return <App userId={userId} />;
}
