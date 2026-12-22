
import React, { useState } from 'react';

export default function CharacterCreator({ onSave }) {
  const [name, setName] = useState('');
  const [style, setStyle] = useState('3D');
  const [gender, setGender] = useState('Masculino');
  const [hair, setHair] = useState('Preto');
  const [outfit, setOutfit] = useState('Casual');
  const [skin, setSkin] = useState('#c68658');
  const [expression, setExpression] = useState('Feliz');
  const [saved, setSaved] = useState(false);

  const save = () => {
    if (!name.trim()) {
      alert('Digite o nome do personagem.');
      return;
    }

    const character = {
      id: Date.now(),
      name,
      style,
      gender,
      hair,
      outfit,
      skin,
      expression
    };

    onSave?.(character);
    setSaved(true);
  };

  return (
    <section style={{
      background: '#11182b',
      padding: 22,
      borderRadius: 20,
      color: 'white',
      marginTop: 20
    }}>
      <h2>🎭 Criador de Personagens</h2>
      <p>Monte seu personagem e salve para usar nas cenas.</p>

      <label>Nome</label>
      <input
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="Nome do personagem"
      />

      <label>Estilo visual</label>
      <select value={style} onChange={e => setStyle(e.target.value)}>
        <option>3D</option>
        <option>2D</option>
        <option>Anime</option>
        <option>Cartoon</option>
      </select>

      <label>Tipo</label>
      <select value={gender} onChange={e => setGender(e.target.value)}>
        <option>Masculino</option>
        <option>Feminino</option>
        <option>Personalizado</option>
      </select>

      <label>Cabelo</label>
      <select value={hair} onChange={e => setHair(e.target.value)}>
        <option>Preto</option>
        <option>Castanho</option>
        <option>Loiro</option>
        <option>Ruivo</option>
        <option>Colorido</option>
      </select>

      <label>Roupa</label>
      <select value={outfit} onChange={e => setOutfit(e.target.value)}>
        <option>Casual</option>
        <option>Social</option>
        <option>Esportivo</option>
        <option>Fantasia</option>
        <option>Futurista</option>
      </select>

      <label>Cor da pele</label>
      <input
        type="color"
        value={skin}
        onChange={e => setSkin(e.target.value)}
      />

      <label>Expressão</label>
      <select value={expression} onChange={e => setExpression(e.target.value)}>
        <option>Feliz</option>
        <option>Sério</option>
        <option>Triste</option>
        <option>Surpreso</option>
      </select>

      <div style={{
        marginTop: 20,
        padding: 20,
        background: '#202b45',
        borderRadius: 16,
        textAlign: 'center'
      }}>
        <div style={{ fontSize: 75 }}>🧍</div>
        <h3>{name || 'Seu personagem'}</h3>
        <p>{style} • {hair} • {outfit}</p>
        <p>{expression}</p>
      </div>

      <button
        onClick={save}
        style={{
          width: '100%',
          padding: 15,
          marginTop: 18,
          background: '#7657ff',
          color: 'white',
          border: 0,
          borderRadius: 12,
          fontWeight: 'bold'
        }}
      >
        💾 Salvar personagem
      </button>

      {saved && <p>✅ Personagem salvo!</p>}
    </section>
  );
}
