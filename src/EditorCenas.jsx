import React from 'react';

export default function EditorCenas({
  cenas = [],
  onChange,
  sceneDurations = [],
  onDurationsChange
}) {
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
      i === indice
        ? { ...cena, [campo]: valor }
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
      background: '#172554'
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
        Edite os textos, as falas, as cores e a duração.
        Você também pode reorganizar a sequência do vídeo.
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
          </select>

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
          />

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
