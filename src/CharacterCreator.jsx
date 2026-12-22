
import React, { useState } from 'react';

function Avatar({ skin, hair, outfit, expression, style, gender }) {
  const hairColors = {
    Preto: '#17151c',
    Castanho: '#59351f',
    Loiro: '#e5bd55',
    Ruivo: '#b84e27',
    Colorido: '#9b55df'
  };

  const clothes = {
    Casual: '#3978d8',
    Social: '#252b40',
    Esportivo: '#20a879',
    Fantasia: '#8c48c9',
    Futurista: '#27b8d4'
  };

  const mouth = {
    Feliz: 'M 83 116 Q 100 133 117 116',
    Sério: 'M 85 121 L 115 121',
    Triste: 'M 83 130 Q 100 112 117 130',
    Surpreso: 'M 94 117 Q 100 139 106 117'
  };

  const is3D = style === '3D';

  return (
    <svg viewBox="0 0 200 260" width="100%" height="100%">
      <defs>
        <linearGradient id="skinGradient" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stopColor={skin} />
          <stop offset="100%" stopColor={skin === '#c68658' ? '#895333' : skin} />
        </linearGradient>
        <linearGradient id="shirtGradient" x1="0" x2="1">
          <stop offset="0%" stopColor={clothes[outfit]} />
          <stop offset="100%" stopColor="#17213b" />
        </linearGradient>
      </defs>

      {/* Corpo e roupa */}
      <path
        d={gender === 'Feminino'
          ? 'M 38 255 Q 42 174 100 168 Q 158 174 162 255 Z'
          : 'M 25 255 Q 30 174 100 168 Q 170 174 175 255 Z'}
        fill={is3D ? 'url(#shirtGradient)' : clothes[outfit]}
      />

      {/* Pescoço */}
      <rect x="85" y="148" width="30" height="35" rx="12" fill={skin} />

      {/* Orelhas */}
      <ellipse cx="54" cy="100" rx="12" ry="19" fill={skin} />
      <ellipse cx="146" cy="100" rx="12" ry="19" fill={skin} />

      {/* Cabeça */}
      <ellipse
        cx="100"
        cy="100"
        rx="48"
        ry="64"
        fill={is3D ? 'url(#skinGradient)' : skin}
      />

      {/* Cabelo */}
      <path
        d="M 52 91 Q 42 25 100 30 Q 158 25 148 91
           Q 137 63 121 66 Q 94 45 74 70 Q 60 73 52 91 Z"
        fill={hairColors[hair]}
      />

      {/* Olhos */}
      <ellipse cx="82" cy="99" rx="5" ry="7" fill="#171717" />
      <ellipse cx="118" cy="99" rx="5" ry="7" fill="#171717" />
      <circle cx="84" cy="97" r="1.7" fill="white" />
      <circle cx="120" cy="97" r="1.7" fill="white" />

      {/* Sobrancelhas */}
      <path d="M 72 87 Q 82 80 91 87" stroke="#39251e" strokeWidth="3" fill="none" />
      <path d="M 109 87 Q 119 80 128 87" stroke="#39251e" strokeWidth="3" fill="none" />

      {/* Nariz */}
      <path d="M 100 101 L 95 113 Q 100 117 105 113" stroke="#875c48" strokeWidth="2" fill="none" />

      {/* Boca */}
      <path d={mouth[expression]} stroke="#762f38" strokeWidth="3" strokeLinecap="round" fill="none" />

      {/* Brilho */}
      {is3D && (
        <ellipse cx="78" cy="75" rx="12" ry="5" fill="white" opacity=".18" />
      )}
    </svg>
  );
}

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

    onSave?.({
      id: Date.now(),
      name,
      style,
      gender,
      hair,
      outfit,
      skin,
      expression
    });

    setSaved(true);
  };

  const field = {
    width: '100%',
    padding: 12,
    marginTop: 7,
    marginBottom: 15,
    borderRadius: 10,
    background: '#202b45',
    color: 'white',
    border: '1px solid #394969',
    fontSize: 15
  };

  return (
    <section style={{
      background: '#11182b',
      padding: 20,
      borderRadius: 20,
      color: 'white',
      marginTop: 20
    }}>
      <h2>🎭 Criador de Personagens</h2>
      <p>Personalize seu personagem e veja o resultado ao vivo.</p>

      <label>Nome do personagem</label>
      <input
        style={field}
        value={name}
        onChange={e => {
          setName(e.target.value);
          setSaved(false);
        }}
        placeholder="Digite um nome"
      />

      <label>Estilo visual</label>
      <select style={field} value={style} onChange={e => setStyle(e.target.value)}>
        <option>3D</option>
        <option>2D</option>
        <option>Anime</option>
        <option>Cartoon</option>
      </select>

      <label>Tipo</label>
      <select style={field} value={gender} onChange={e => setGender(e.target.value)}>
        <option>Masculino</option>
        <option>Feminino</option>
        <option>Personalizado</option>
      </select>

      <label>Cabelo</label>
      <select style={field} value={hair} onChange={e => setHair(e.target.value)}>
        <option>Preto</option>
        <option>Castanho</option>
        <option>Loiro</option>
        <option>Ruivo</option>
        <option>Colorido</option>
      </select>

      <label>Roupa</label>
      <select style={field} value={outfit} onChange={e => setOutfit(e.target.value)}>
        <option>Casual</option>
        <option>Social</option>
        <option>Esportivo</option>
        <option>Fantasia</option>
        <option>Futurista</option>
      </select>

      <label>Cor da pele</label>
      <input
        style={{ ...field, height: 48, padding: 5 }}
        type="color"
        value={skin}
        onChange={e => setSkin(e.target.value)}
      />

      <label>Expressão</label>
      <select style={field} value={expression} onChange={e => setExpression(e.target.value)}>
        <option>Feliz</option>
        <option>Sério</option>
        <option>Triste</option>
        <option>Surpreso</option>
      </select>

      <div style={{
        marginTop: 15,
        padding: 20,
        background: 'radial-gradient(circle, #35466b, #18233c)',
        borderRadius: 18,
        textAlign: 'center'
      }}>
        <div style={{ width: 210, height: 260, margin: 'auto' }}>
          <Avatar
            skin={skin}
            hair={hair}
            outfit={outfit}
            expression={expression}
            style={style}
            gender={gender}
          />
        </div>
        <h3>{name || 'Seu personagem'}</h3>
        <p>{style} • {hair} • {outfit}</p>
        <p>{expression}</p>
      </div>

      <button
        onClick={save}
        style={{
          width: '100%',
          padding: 16,
          marginTop: 18,
          background: '#7657ff',
          color: 'white',
          border: 0,
          borderRadius: 12,
          fontWeight: 'bold',
          fontSize: 16
        }}
      >
        💾 Salvar personagem
      </button>

      {saved && <p>✅ Personagem salvo!</p>}
    </section>
  );
}
