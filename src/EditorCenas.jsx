import React, { useState } from 'react';
import {
  DURACAO_MAXIMA_CENA,
  DURACAO_MINIMA_CENA,
  DURACAO_PADRAO_CENA,
  limitarDuracao,
  moverItem,
  normalizarDuracoes
} from './sceneUtils.js';

export default function EditorCenas({
  cenas = [],
  onChange,
  sceneDurations = [],
  onDurationsChange
}) {
  const [enviandoImagem, setEnviandoImagem] = useState(null);
  const [mensagemImagem, setMensagemImagem] = useState({});

  const estilo = {
    width: '100%',
    padding: 12,
    margin: '8px 0 14px',
    boxSizing: 'border-box',
    borderRadius: 8,
    border: '1px solid #394565',
    background: '#101a35',
    color: 'white',
    fontSize: 15
  };

  const botao = {
    padding: '10px 14px',
    border: 0,
    borderRadius: 8,
    background: '#7547ff',
    color: 'white',
    fontWeight: 'bold',
    cursor: 'pointer'
  };

  function atualizarCena(indice, campo, valor) {
    const novasCenas = cenas.map((cena, i) =>
      i === indice ? { ...cena, [campo]: valor } : cena
    );

    onChange(novasCenas);
  }

  function prepararImagem(arquivo) {
    return new Promise((resolve, reject) => {
      if (!arquivo) {
        reject(new Error('Nenhum arquivo foi selecionado.'));
        return;
      }

      const leitor = new FileReader();

      leitor.onload = () => {
        const imagem = new Image();

        imagem.onload = () => {
          try {
            const limite = 1280;
            const proporcao = Math.min(
              1,
              limite / Math.max(imagem.width, imagem.height)
            );

            const largura = Math.max(
              1,
              Math.round(imagem.width * proporcao)
            );

            const altura = Math.max(
              1,
              Math.round(imagem.height * proporcao)
            );

            const canvas = document.createElement('canvas');
            canvas.width = largura;
            canvas.height = altura;

            const contexto = canvas.getContext('2d');

            if (!contexto) {
              reject(new Error('Não consegui preparar esta imagem.'));
              return;
            }

            contexto.drawImage(imagem, 0, 0, largura, altura);

            const resultado = canvas.toDataURL('image/jpeg', 0.78);

            if (!resultado || resultado.length < 100) {
              reject(new Error('A imagem não pôde ser convertida.'));
              return;
            }

            resolve(resultado);
          } catch (erro) {
            reject(new Error('Erro ao preparar a imagem.'));
          }
        };

        imagem.onerror = () => {
          reject(new Error(
            'O celular não conseguiu abrir este formato de imagem. Tente uma foto JPG ou PNG.'
          ));
        };

        imagem.src = leitor.result;
      };

      leitor.onerror = () => {
        reject(new Error('Não consegui ler o arquivo escolhido.'));
      };

      leitor.readAsDataURL(arquivo);
    });
  }

  async function escolherImagem(indice, arquivo) {
    if (!arquivo) {
      setMensagemImagem(atual => ({
        ...atual,
        [indice]: 'Nenhum arquivo foi recebido.'
      }));
      return;
    }

    setMensagemImagem(atual => ({
      ...atual,
      [indice]: `Arquivo recebido: ${arquivo.name || 'imagem'}`
    }));

    setEnviandoImagem(indice);

    try {
      const imagemPreparada = await prepararImagem(arquivo);

      const novasCenas = cenas.map((cena, i) =>
        i === indice
          ? {
              ...cena,
              imageData: imagemPreparada,
              imageSource: 'upload'
            }
          : cena
      );

      onChange(novasCenas);

      setMensagemImagem(atual => ({
        ...atual,
        [indice]: 'Imagem adicionada com sucesso!'
      }));
    } catch (erro) {
      setMensagemImagem(atual => ({
        ...atual,
        [indice]: erro.message || 'Não consegui carregar a imagem.'
      }));
    } finally {
      setEnviandoImagem(null);
    }
  }

  function removerImagem(indice) {
    const novasCenas = cenas.map((cena, i) =>
      i === indice
        ? {
            ...cena,
            imageData: '',
            imageSource: ''
          }
        : cena
    );

    onChange(novasCenas);

    setMensagemImagem(atual => ({
      ...atual,
      [indice]: 'Imagem removida.'
    }));
  }

  function moverCena(indice, direcao) {
    const destino = indice + direcao;

    if (destino < 0 || destino >= cenas.length) return;

    onChange(moverItem(cenas, indice, direcao));

    if (onDurationsChange) {
      const duracoesAtuais = normalizarDuracoes(sceneDurations, cenas.length);
      onDurationsChange(moverItem(duracoesAtuais, indice, direcao));
    }
  }

  function excluirCena(indice) {
    if (cenas.length <= 1) {
      alert('O vídeo precisa ter pelo menos uma cena.');
      return;
    }

    if (!window.confirm('Deseja excluir esta cena?')) return;

    onChange(cenas.filter((_, i) => i !== indice));

    if (onDurationsChange) {
      const duracoesAtuais = normalizarDuracoes(sceneDurations, cenas.length);
      onDurationsChange(duracoesAtuais.filter((_, i) => i !== indice));
    }
  }

  function adicionarCena() {
    const sufixo = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const novaCena = {
      id: `cena-${sufixo}`,
      name: `Cena ${cenas.length + 1}`,
      description: '',
      dialogue: '',
      action: 'parado',
      camera: 'zoom_in',
      transicao: 'fade',
      legendaCustom: '',
      notaAudio: '',
      durationInSeconds: DURACAO_PADRAO_CENA,
      background: '#172554',
      imageData: '',
      imageSource: ''
    };

    onChange([...cenas, novaCena]);

    if (onDurationsChange) {
      onDurationsChange(
        normalizarDuracoes(
          [...sceneDurations, DURACAO_PADRAO_CENA],
          cenas.length + 1
        )
      );
    }
  }

  function alterarDuracao(indice, valor) {
    if (!onDurationsChange) return;

    const novasDuracoes = normalizarDuracoes(sceneDurations, cenas.length);
    novasDuracoes[indice] = limitarDuracao(valor, DURACAO_PADRAO_CENA);

    onDurationsChange(novasDuracoes);
  }

  return (
    <section style={{
      maxWidth: 800,
      margin: 'auto',
      color: 'white'
    }}>
      <h2>✏️ Editor de cenas</h2>

      <p style={{ color: '#b8c4df' }}>
        Edite textos, falas, cores, duração e imagens de cada cena.
      </p>

      <div style={{
        background: '#18223b',
        padding: 14,
        borderRadius: 10,
        marginBottom: 20
      }}>
        <strong>{cenas.length} cena(s) no projeto</strong>
      </div>

      {cenas.map((cena, indice) => (
        <article
          key={cena.id || indice}
          style={{
            background: '#18223b',
            border: '1px solid #394565',
            borderRadius: 12,
            padding: 16,
            marginBottom: 18
          }}
        >
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap'
          }}>
            <h3>🎬 Cena {indice + 1}</h3>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                style={botao}
                disabled={indice === 0}
                onClick={() => moverCena(indice, -1)}
              >
                ↑
              </button>

              <button
                style={botao}
                disabled={indice === cenas.length - 1}
                onClick={() => moverCena(indice, 1)}
              >
                ↓
              </button>

              <button
                style={{ ...botao, background: '#b83d55' }}
                onClick={() => excluirCena(indice)}
              >
                🗑️
              </button>
            </div>
          </div>

          <label>Nome da cena</label>
          <input
            value={cena.name || ''}
            onChange={e =>
              atualizarCena(indice, 'name', e.target.value)
            }
            style={estilo}
          />

          <label>Descrição e narração</label>
          <textarea
            value={cena.description || ''}
            onChange={e =>
              atualizarCena(indice, 'description', e.target.value)
            }
            rows={4}
            placeholder="Descreva o que acontece nesta cena..."
            style={estilo}
          />

          <label>Falas dos personagens</label>
          <textarea
            value={cena.dialogue || ''}
            onChange={e =>
              atualizarCena(indice, 'dialogue', e.target.value)
            }
            rows={3}
            placeholder="Personagem: escreva a fala aqui..."
            style={estilo}
          />

          <label>Ação dos personagens</label>
          <select
            value={cena.action || 'parado'}
            onChange={e =>
              atualizarCena(indice, 'action', e.target.value)
            }
            style={estilo}
          >
            <option value="parado">Parado</option>
            <option value="conversar">Conversar</option>
            <option value="reagir">Reagir</option>
            <option value="apontar">Apontar</option>
            <option value="andar">Andar</option>
            <option value="correr">Correr</option>
            <option value="comemorar">Comemorar</option>
          </select>

          <label>Movimento de câmera</label>
          <select
            value={cena.camera || 'zoom_in'}
            onChange={e =>
              atualizarCena(indice, 'camera', e.target.value)
            }
            style={estilo}
          >
            <option value="zoom_in">Aproximar (Zoom in)</option>
            <option value="zoom_out">Afastar (Zoom out)</option>
            <option value="pan_esquerda">Deslizar para esquerda</option>
            <option value="pan_direita">Deslizar para direita</option>
            <option value="estatico">Câmera parada</option>
          </select>

          <label>Transição da cena</label>
          <select
            value={cena.transicao || 'fade'}
            onChange={e =>
              atualizarCena(indice, 'transicao', e.target.value)
            }
            style={estilo}
          >
            <option value="fade">Fade suave</option>
            <option value="corte">Corte direto</option>
            <option value="zoom">Zoom</option>
          </select>

          <label>Legenda personalizada (opcional — substitui o texto automático no SRT/vídeo)</label>
          <textarea
            value={cena.legendaCustom || ''}
            onChange={e =>
              atualizarCena(indice, 'legendaCustom', e.target.value)
            }
            rows={2}
            placeholder="Deixe vazio para usar a fala e descrição automaticamente..."
            style={estilo}
          />

          <label>Nota de música / efeito sonoro (planejamento)</label>
          <input
            value={cena.notaAudio || ''}
            onChange={e =>
              atualizarCena(indice, 'notaAudio', e.target.value)
            }
            placeholder="Ex.: trilha calma, passos leves, vento..."
            style={estilo}
          />

          <label>Cor de fundo da cena</label>
          <input
            type="color"
            value={cena.background || '#172554'}
            onChange={e =>
              atualizarCena(indice, 'background', e.target.value)
            }
            style={{
              display: 'block',
              width: 70,
              height: 45,
              margin: '10px 0 18px'
            }}
          />           <div style={{
            background: '#101a35',
            padding: 14,
            borderRadius: 10,
            margin: '15px 0'
          }}>
            <h3>🖼️ Imagem desta cena</h3>

            {cena.imageData ? (
              <>
                <img
                  src={cena.imageData}
                  alt={`Imagem da cena ${indice + 1}`}
                  style={{
                    display: 'block',
                    width: '100%',
                    maxHeight: 260,
                    objectFit: 'contain',
                    borderRadius: 8,
                    marginBottom: 12
                  }}
                />

                <p style={{ color: '#64e6bb' }}>
                  ✓ Imagem adicionada à cena!
                </p>

                <button
                  style={{
                    ...botao,
                    background: '#b83d55',
                    width: '100%',
                    marginBottom: 10
                  }}
                  onClick={() => removerImagem(indice)}
                >
                  Remover imagem
                </button>
              </>
            ) : (
              <p style={{ color: '#b8c4df' }}>
                Esta cena ainda não tem imagem.
              </p>
            )}

            {mensagemImagem[indice] && (
              <p style={{
                color: mensagemImagem[indice].includes('sucesso')
                  ? '#64e6bb'
                  : '#ffd166',
                overflowWrap: 'anywhere'
              }}>
                {mensagemImagem[indice]}
              </p>
            )}
            <div style={{
              position: 'relative',
              width: '100%',
              marginTop: 12
            }}>
              <div style={{
                ...botao,
                width: '100%',
                boxSizing: 'border-box',
                padding: 15,
                textAlign: 'center',
                background: enviandoImagem === indice
                  ? '#475569'
                  : '#7547ff'
              }}>
                {enviandoImagem === indice
                  ? 'Preparando imagem...'
                  : '📱 Escolher imagem da galeria'}
              </div>

              <input
                type="file"
                accept="image/*"
                disabled={enviandoImagem !== null}
                aria-label="Escolher imagem da galeria"
                onChange={e => {
                  const arquivo = e.currentTarget.files?.[0];

                  if (arquivo) {
                    escolherImagem(indice, arquivo);
                  } else {
                    setMensagemImagem(atual => ({
                      ...atual,
                      [indice]: 'O celular não enviou nenhum arquivo.'
                    }));
                  }

                  e.currentTarget.value = '';
                }}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  opacity: 0,
                  cursor: 'pointer'
                }}
              />
            </div>
          </div>

          <label>Duração da cena em segundos</label>
          <input
            type="number"
            min={DURACAO_MINIMA_CENA}
            max={DURACAO_MAXIMA_CENA}
            value={sceneDurations[indice] || DURACAO_PADRAO_CENA}
            onChange={e =>
              alterarDuracao(indice, e.target.value)
            }
            style={estilo}
          />
        </article>
      ))}

      <button
        style={{
          ...botao,
          width: '100%',
          padding: 15,
          background: '#168b73',
          marginBottom: 20
        }}
        onClick={adicionarCena}
      >
        + Adicionar nova cena
      </button>
    </section>
  );
}
