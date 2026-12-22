
import React, { useState } from 'react';

const estilos = ['3D', '2D', 'Anime', 'Cartoon'];
const cabelos = ['Preto', 'Castanho', 'Loiro', 'Ruivo', 'Colorido'];
const roupas = ['Casual', 'Social', 'Esportivo', 'Fantasia', 'Futurista'];
const expressoes = ['Feliz', 'Sério', 'Triste', 'Surpreso'];

const personagemPadrao = {
  id: '',
  name: 'Meu personagem',
  gender: 'Masculino',
  style: '3D',
  hair: 'Castanho',
  skin: '#c68658',
  eyes: '#3985db',
  outfit: 'Casual',
  expression: 'Feliz',
  description: ''
};

const coresCabelo = {
  Preto: '#17151c',
  Castanho: '#59351f',
  Loiro: '#e5bd55',
  Ruivo: '#b84e27',
  Colorido: '#9b55df'
};

const coresRoupa = {
  Casual: '#3985db',
  Social: '#263b70',
  Esportivo: '#22a06b',
  Fantasia: '#9149d8',
  Futurista: '#16a6b5'
};

export default function CharacterCreator({
  onSave,
  initialCharacter = null
}) {
  const [personagem, setPersonagem] = useState(() => ({
    ...personagemPadrao,
    ...(initialCharacter || {})
  }));

  const [showPreview, setShowPreview] = useState(true);

  const atualizar = (campo, valor) => {
    setPersonagem(atual => ({
      ...atual,
      [campo]: valor
    }));
  };

  const salvar = () => {
    if (!personagem.name.trim()) {
      alert('Digite um nome para o personagem.');
      return;
    }

    const salvo = {
      ...personagem,
      name: personagem.name.trim(),
      id: personagem.id || Date.now().toString()
    };

    onSave?.(salvo);

    alert(
      initialCharacter
        ? 'Personagem atualizado com sucesso!'
        : 'Personagem criado com sucesso!'
    );
  };

  const roupa = coresRoupa[personagem.outfit] || '#3985db';

  return (
    <div style={pagina}>
      <h1 style={{ textAlign: 'center' }}>
        🎭 Criador de personagens
      </h1>

      <p style={{ textAlign: 'center', color: '#aeb9d5' }}>
        {initialCharacter
          ? 'Edite as características do seu personagem'
          : 'Crie personagens para seus vídeos'}
      </p>

      <div style={grade}>
        <section style={painel}>
          <h2>Personalização</h2>

          <label>Nome</label>
          <input
            value={personagem.name}
            onChange={e => atualizar('name', e.target.value)}
            style={campo}
          />

          <label>Descrição do personagem</label>
          <textarea
            value={personagem.description}
            onChange={e => atualizar('description', e.target.value)}
            placeholder="Descreva seu personagem..."
            style={{ ...campo, minHeight: 90 }}
          />

          <label>Tipo de personagem</label>
          <select
            value={personagem.gender}
            onChange={e => atualizar('gender', e.target.value)}
            style={campo}
          >
            <option>Masculino</option>
            <option>Feminino</option>
            <option>Personalizado</option>
          </select>

          <label>Estilo visual</label>
          <select
            value={personagem.style}
            onChange={e => atualizar('style', e.target.value)}
            style={campo}
          >
            {estilos.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Cabelo</label>
          <select
            value={personagem.hair}
            onChange={e => atualizar('hair', e.target.value)}
            style={campo}
          >
            {cabelos.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Cor da pele</label>
          <input
            type="color"
            value={personagem.skin}
            onChange={e => atualizar('skin', e.target.value)}
            style={campo}
          />

          <label>Cor dos olhos</label>
          <input
            type="color"
            value={personagem.eyes}
            onChange={e => atualizar('eyes', e.target.value)}
            style={campo}
          />

          <label>Roupa</label>
          <select
            value={personagem.outfit}
            onChange={e => atualizar('outfit', e.target.value)}
            style={campo}
          >
            {roupas.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <label>Expressão</label>
          <select
            value={personagem.expression}
            onChange={e => atualizar('expression', e.target.value)}
            style={campo}
          >
            {expressoes.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <button onClick={salvar} style={botao}>
            💾 {initialCharacter
              ? 'Salvar alterações'
              : 'Salvar personagem'}
          </button>
        </section>

        <section style={previa}>
          <h2>Prévia do personagem</h2>

          <button
            onClick={() => setShowPreview(!showPreview)}
            style={{ ...botao, marginBottom: 15 }}
          >
            {showPreview ? 'Ocultar prévia' : 'Mostrar prévia'}
          </button>

          {showPreview && (
            <>
              <svg
                viewBox="0 0 220 300"
                width="100%"
                style={{ maxWidth: 280 }}
              >
                <defs>
                  <linearGradient id="roupaPersonagem">
                    <stop stopColor={roupa} />
                    <stop offset="1" stopColor="#17254c" />
                  </linearGradient>
                </defs>

                <ellipse
                  cx="110"
                  cy="275"
                  rx="75"
                  ry="12"
                  fill="#000"
                  opacity=".3"
                />

                <path
                  d="M35 280 Q35 190 110 180 Q185 190 185 280Z"
                  fill="url(#roupaPersonagem)"
                />

                <rect
                  x="94"
                  y="145"
                  width="32"
                  height="45"
                  rx="12"
                  fill={personagem.skin}
                />

                <ellipse
                  cx="110"
                  cy="105"
                  rx="53"
                  ry="65"
                  fill={personagem.skin}
                />

                <path
                  d="M57 99 Q45 25 110 30 Q175 25 163 99 Q150 62 125 69 Q91 51 68 91Z"
                  fill={coresCabelo[personagem.hair]}
                />

                <ellipse
                  cx="91"
                  cy="105"
                  rx="6"
                  ry="8"
                  fill={personagem.eyes}
                />

                <ellipse
                  cx="129"
                  cy="105"
                  rx="6"
                  ry="8"
                  fill={personagem.eyes}
                />

                <circle cx="92" cy="105" r="2.5" fill="white" />
                <circle cx="130" cy="105" r="2.5" fill="white" />

                <path
                  d={
                    personagem.expression === 'Feliz'
                      ? 'M88 137 Q110 157 132 137'
                      : personagem.expression === 'Triste'
                      ? 'M88 150 Q110 130 132 150'
                      : personagem.expression === 'Surpreso'
                      ? 'M103 135 Q110 160 117 135'
                      : 'M92 143 L128 143'
                  }
                  stroke="#762f38"
                  strokeWidth="4"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>

              <h2>{personagem.name}</h2>
              <p>{personagem.style} • {personagem.outfit}</p>
              <p>{personagem.description}</p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

const pagina = {
  background: '#101426',
  color: 'white',
  minHeight: '100vh',
  padding: 20,
  fontFamily: 'Arial'
};

const grade = {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))',
  gap: 25,
  maxWidth: 1000,
  margin: 'auto'
};

const painel = {
  background: '#1b2440',
  padding: 20,
  borderRadius: 18
};

const previa = {
  background: 'linear-gradient(145deg,#27375f,#101426)',
  padding: 20,
  borderRadius: 18,
  textAlign: 'center'
};

const campo = {
  display: 'block',
  width: '100%',
  boxSizing: 'border-box',
  padding: 12,
  margin: '8px 0 16px',
  borderRadius: 9,
  border: '1px solid #465477',
  background: '#101a30',
  color: 'white',
  fontSize: 16
};

const botao = {
  width: '100%',
  padding: 15,
  border: 0,
  borderRadius: 10,
  background: '#7357ed',
  color: 'white',
  fontWeight: 'bold',
  fontSize: 16,
  cursor: 'pointer',
  marginTop: 15
};
