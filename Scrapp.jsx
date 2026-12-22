import React, { useState } from 'react';
import {
  Film,
  Sparkles,
  Image,
  Video,
  Settings,
  Download,
  WandSparkles
} from 'lucide-react';

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('3D');
  const [duration, setDuration] = useState('30 segundos');
  const [status, setStatus] = useState('');

  function generateVideo() {
    if (!prompt.trim()) {
      setStatus('Escreva uma descrição para o seu vídeo.');
      return;
    }

    setStatus('Seu projeto foi preparado! Em breve vamos conectar o motor de geração de vídeo IA.');
  }

  return (
    <main className="app">
      <header className="topbar">
        <div className="logo">
          <Film size={27} />
          <span>ESTÚDIO <b>IA</b></span>
        </div>
        <span className="version">VERSÃO 1.0</span>
      </header>

      <section className="hero">
        <span className="tag"><Sparkles size={15} /> CRIAÇÃO COM INTELIGÊNCIA ARTIFICIAL</span>
        <h1>Transforme suas ideias em <span>vídeos incríveis.</span></h1>
        <p>Crie vídeos 2D e 3D a partir de uma descrição.</p>
      </section>

      <section className="workspace">
        <div className="section-title">
          <WandSparkles size={22} />
          <h2>Criar novo vídeo</h2>
        </div>

        <label>Descreva o vídeo que deseja criar</label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Exemplo: Um personagem caminhando por uma cidade futurista, com prédios iluminados e uma câmera cinematográfica..."
        />

        <label>Estilo visual</label>
        <div className="options">
          {['2D', '3D'].map(item => (
            <button
              key={item}
              className={style === item ? 'option active' : 'option'}
              onClick={() => setStyle(item)}
            >
              <Image size={18} /> {item}
            </button>
          ))}
        </div>

        <label>Duração do vídeo</label>
        <select value={duration} onChange={(e) => setDuration(e.target.value)}>
          <option>15 segundos</option>
          <option>30 segundos</option>
          <option>1 minuto</option>
          <option>3 minutos</option>
          <option>5 minutos</option>
          <option>10 minutos</option>
        </select>

        <button className="generate" onClick={generateVideo}>
          <Sparkles size={19} /> GERAR MEU VÍDEO
        </button>

        {status && <p className="status">{status}</p>}
      </section>

      <section className="features">
        <div><Video /><b>Vídeos 2D e 3D</b><p>Criação em diferentes estilos.</p></div>
        <div><Settings /><b>Qualidade Full HD</b><p>Preparado para exportação em 1080p.</p></div>
        <div><Download /><b>Exportação</b><p>Área de preparação dos seus projetos.</p></div>
      </section>

      <footer>ESTÚDIO IA © 2026 — SEU UNIVERSO DE CRIAÇÃO</footer>
    </main>
  );
}
