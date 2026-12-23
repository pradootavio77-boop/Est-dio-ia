import React, { useState } from 'react';

export default function EditorCenas({
  cenas = [],
  onChange,
  sceneDurations = [],
  onDurationsChange
}) {
  const [enviandoImagem, setEnviandoImagem] = useState(null);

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

  async function prepararImagem(arquivo) {
    return new Promise((resolve, reject) => {
      const leitor = new FileReader();

      leitor.onload = () => {
        const imagem = new Image();

        imagem.onload = () => {
          const limite = 1280;
          const proporcao = Math.min(
            1,
            limite / Math.max(imagem.width, imagem.height)
          );

          const largura = Math.round(imagem.width * proporcao);
          const altura = Math.round(imagem.height * proporcao);

          const canvas = document.createElement('canvas');
          canvas.width = largura;
          canvas.height = altura;

          const contexto = canvas.getContext('2d');

          if (!contexto) {
            reject(new Error('Não consegui preparar esta imagem.'));
            return;
          }

          contexto.drawImage(imagem, 0, 0, largura, altura);

          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };

        imagem.onerror = () => {
          reject(new Error('Não consegui abrir esta imagem.'));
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
    if (!arquivo) return;

    if (!arquivo.type.startsWith('image/')) {
      alert('Escolha um arquivo de imagem.');
      return;
    }

    setEnviandoImagem(indice);

    try {
      const imagemPreparada = await prepararImagem(arquivo);

      // Atualiza imagem e origem juntas para não sobrescrever os dados.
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

    } catch (erro) {
      alert(erro.message || 'Não consegui carregar a imagem.');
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
  }

  function moverCena(indice, direcao) {
    const destino = indice + direcao;

    if (destino < 0 || destino >= cenas.length) return;

    const novasCenas = [...cenas];
    const temporaria = novasCenas[indice];

    novasCenas[indice] = novasCenas[destino];
    novasCenas[destino] = temporaria;

    onChange(novasCenas);

    if (onDurationsChange) {
      const novasDuracoes = [...sceneDurations];
      const duracaoTemporaria = novasDuracoes[indice];

      novasDuracoes[indice] = novasDuracoes[destino];
      novasDuracoes[destino] = duracaoTemporaria;

      onDurationsChange(novasDuracoes);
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
      onDurationsChange(
        sceneDurations.filter((_, i) => i !== indice)
      );
    }
  }

  function adicionarCena() {
    const novaCena = {
      id: `cena-${Date.now()}`,
      name: `Cena ${cenas.length + 1}`,
      description: '',
      dialogue: '',
      action: 'parado',
      background: '#172554',
      imageData: '',
      imageSource: ''
    };

    onChange([...cenas, novaCena]);

    if (onDurationsChange) {
      onDurationsChange([...sceneDurations, 5]);
    }
  }

  function alterarDuracao(indice, valor) {
    if (!onDurationsChange) return;

    const novasDuracoes = [...sceneDurations];

    while (novasDuracoes.length < cenas.length) {
      novasDuracoes.push(5);
    }

    novasDuracoes[indice] = Math.max(1, Number(valor) || 1);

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

            <div style={{
              display: 'flex',
              gap: 6
            }}>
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
          </select>          <label>Cor de fundo da cena</label>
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
          />

          <div style={{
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

            <label
              style={{
                display: 'block',
                background: '#7547ff',
                padding: 14,
                borderRadius: 8,
                textAlign: 'center',
                fontWeight: 'bold',
                cursor: 'pointer'
              }}
            >
              {enviandoImagem === indice
                ? 'Preparando imagem...'
                : '📱 Escolher imagem da galeria'}

              <input
                type="file"
                accept="image/*"
                disabled={enviandoImagem !== null}
                onChange={e => {
                  escolherImagem(indice, e.target.files?.[0]);
                  e.target.value = '';
                }}
                style={{ display: 'none' }}
              />
            </label>
          </div>

          <label>Duração da cena em segundos</label>
          <input
            type="number"
            min="1"
            max="300"
            value={sceneDurations[indice] || 5}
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
