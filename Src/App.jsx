
import React, { useState } from 'react';
import {
  Film, Sparkles, Image, Video, Download, WandSparkles,
  Play, Pause, Plus, Trash2, Layers, Clock3, Monitor,
  Type, Box, Settings, Move
} from 'lucide-react';

const initialScenes = [
  { id: 1, name: 'Cena 1', title: 'Meu novo projeto', duration: 10, prompt: '' }
];

export default function App() {
  const [scenes, setScenes] = useState(initialScenes);
  const [activeScene, setActiveScene] = useState(1);
  const [style, setStyle] = useState('3D');
  const [duration, setDuration] = useState(30);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [layers, setLayers] = useState([
    { id: 1, name: 'Texto principal', type: 'Texto', visible: true },
    { id: 2, name: 'Imagem de fundo', type: 'Imagem', visible: true }
  ]);
  const [status, setStatus] = useState('');

  const scene = scenes.find(s => s.id === activeScene) || scenes[0];

  function updateScene(field, value) {
    setScenes(old => old.map(s =>
      s.id === activeScene ? { ...s, [field]: value } : s
    ));
  }

  function addScene() {
    const id = Math.max(0, ...scenes.map(s => s.id)) + 1;
    setScenes(old => [...old, {
      id, name: `Cena ${id}`, title: `Cena ${id}`,
      duration: 10, prompt: ''
    }]);
    setActiveScene(id);
    setProgress(0);
    setStatus('Nova cena adicionada!');
  }

  function deleteScene(id) {
    if (scenes.length === 1) {
      setStatus('O projeto precisa ter pelo menos uma cena.');
      return;
    }
    const remaining = scenes.filter(s => s.id !== id);
    setScenes(remaining);
    if (activeScene === id) setActiveScene(remaining[0].id);
  }

  function addLayer(type) {
    const id = Math.max(0, ...layers.map(l => l.id)) + 1;
    setLayers(old => [...old, {
      id, name: `${type} ${id}`, type, visible: true
    }]);
    setStatus(`${type} adicionada!`);
  }

  function downloadProject() {
    const project = {
      name: 'Meu projeto - Estúdio IA',
      style,
      resolution: '1920x1080',
      duration,
      scenes,
      layers
    };
    const file = new Blob(
      [JSON.stringify(project, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'projeto-estudio-ia.json';
    link.click();
    URL.revokeObjectURL(url);
    setStatus('Configurações do projeto baixadas!');
  }

  return (
    <main className="studio">
      <style>{`
        * { box-sizing:border-box; }
        body { margin:0; background:#080b16; color:#f5f5ff; font-family:Arial,sans-serif; }
        button,textarea,select,input { font:inherit; }
        button { cursor:pointer; }
        .studio { min-height:100vh; padding:16px; max-width:1500px; margin:auto; }
        .top { display:flex; justify-content:space-between; align-items:center; padding:12px 4px 20px; border-bottom:1px solid #252b40; gap:10px; }
        .brand { display:flex; align-items:center; gap:10px; font-size:19px; font-weight:bold; }
        .purple { color:#a78bfa; }
        .topright { display:flex; gap:10px; align-items:center; color:#aab0c5; font-size:12px; }
        .download { border:0; background:#8059e8; color:white; padding:11px 14px; border-radius:9px; display:flex; gap:7px; align-items:center; }
        .layout { display:grid; grid-template-columns:220px minmax(0,1fr) 250px; gap:14px; margin-top:18px; }
        .panel { background:#111629; border:1px solid #29304a; border-radius:13px; padding:15px; min-width:0; }
        .panel h3 { font-size:14px; margin:0 0 15px; }
        .muted { color:#9099b2; font-size:12px; }
        .tool { width:100%; border:1px solid #303953; background:#0b1020; color:#e5e7f4; border-radius:8px; padding:11px; display:flex; align-items:center; gap:10px; margin:8px 0; text-align:left; }
        .tool:active,.tool:hover { border-color:#9b7bff; }
        .center { min-width:0; }
        .preview { min-height:300px; aspect-ratio:16/9; max-height:480px; background:radial-gradient(ellipse at center,#252044,#090d1a 75%); border:1px solid #34304e; border-radius:12px; display:flex; flex-direction:column; justify-content:center; align-items:center; text-align:center; padding:20px; overflow:hidden; }
        .preview h2 { font-size:clamp(20px,4vw,38px); margin:12px 0; }
        .preview p { color:#aaa5c4; font-size:13px; }
        .controls { display:flex; align-items:center; justify-content:center; gap:14px; padding:14px; }
        .round { width:38px; height:38px; border:0; border-radius:50%; background:#8059e8; color:white; display:grid; place-items:center; }
        .field { width:100%; background:#090e20; color:white; border:1px solid #343c59; border-radius:8px; padding:11px; margin:7px 0 14px; }
        .field:focus { outline:1px solid #a78bfa; }
        textarea.field { min-height:90px; resize:vertical; }
        .tabs { display:flex; gap:8px; margin-bottom:14px; }
        .tab { flex:1; padding:10px; background:#090e20; color:#aaa; border:1px solid #343c59; border-radius:8px; }
        .tab.active { color:#d7caff; border-color:#a78bfa; background:#282044; }
        .scene { display:flex; gap:7px; align-items:center; margin:8px 0; }
        .sceneBtn { flex:1; text-align:left; padding:10px; background:#090e20; color:#ddd; border:1px solid #303953; border-radius:8px; }
        .sceneBtn.active { border-color:#a78bfa; color:#d8caff; }
        .small { border:0; color:#aaa; background:transparent; padding:7px; }
        .add { width:100%; padding:10px; background:#282044; color:#d8caff; border:1px dashed #8065ca; border-radius:8px; margin-top:10px; }
        .timeline { margin-top:14px; }
        .track { background:#090e20; padding:12px; border-radius:8px; margin:9px 0; }
        .trackhead { display:flex; justify-content:space-between; color:#b9bfd2; font-size:12px; margin-bottom:9px; }
        input[type=range] { width:100%; accent-color:#a78bfa; }
        .layer { display:flex; justify-content:space-between; align-items:center; gap:5px; padding:10px 0; border-bottom:1px solid #252b40; font-size:12px; }
        .layer button { background:transparent; border:0; color:#aaa; }
        .status { color:#c9b9ff; text-align:center; font-size:12px; min-height:20px; margin:12px; }
        .generate { width:100%; padding:13px; border:0; border-radius:9px; background:linear-gradient(100deg,#7955e8,#a45be9); color:white; font-weight:bold; margin-top:10px; }
        .bottom { color:#707991; font-size:11px; text-align:center; padding:25px; }
        @media(max-width:900px) { .layout { grid-template-columns:1fr 1fr; } .center { grid-column:1/-1; grid-row:1; } }
        @media(max-width:560px) { .studio { padding:10px; } .layout { grid-template-columns:1fr; } .center { grid-column:auto; grid-row:auto; } .preview { min-height:210px; } .topright .muted { display:none; } }
      `}</style>

      <header className="top">
        <div className="brand">
          <Film className="purple" size={26}/>
          ESTÚDIO <span className="purple">IA</span>
        </div>
        <div className="topright">
          <span className="muted">EDITOR DE VÍDEOS</span>
          <button className="download" onClick={downloadProject}>
            <Download size={16}/> Salvar projeto
          </button>
        </div>
      </header>

      <div className="layout">
        <aside className="panel">
          <h3><WandSparkles size={17} className="purple"/> Ferramentas</h3>
          <button className="tool" onClick={() => addLayer('Texto')}><Type size={18}/> Adicionar texto</button>
          <button className="tool" onClick={() => addLayer('Imagem')}><Image size={18}/> Adicionar imagem</button>
          <button className="tool" onClick={() => addLayer('Vídeo')}><Video size={18}/> Adicionar vídeo</button>
          <button className="tool" onClick={() => addLayer('Objeto 3D')}><Box size={18}/> Objeto 3D</button>
          <button className="tool" onClick={() => addLayer('Movimento')}><Move size={18}/> Movimento</button>

          <h3 style={{marginTop:25}}><Layers size={17} className="purple"/> Cenas</h3>
          {scenes.map(s => (
            <div className="scene" key={s.id}>
              <button className={`sceneBtn ${activeScene === s.id ? 'active' : ''}`} onClick={() => setActiveScene(s.id)}>
                <Film size={14}/> {s.name}
              </button>
              <button className="small" onClick={() => deleteScene(s.id)}><Trash2 size={15}/></button>
            </div>
          ))}
          <button className="add" onClick={addScene}><Plus size={15}/> Nova cena</button>
        </aside>

        <section className="center">
          <div className="panel">
            <div style={{display:'flex',justifyContent:'space-between',gap:10,marginBottom:12}}>
              <h3>Pré-visualização</h3>
              <span className="muted"><Monitor size={14}/> 1920 × 1080</span>
            </div>
            <div className="preview">
              <Sparkles size={32} className="purple"/>
              <h2>{scene.title || 'Seu vídeo começa aqui'}</h2>
              <p>{scene.prompt || 'Descreva sua ideia no painel de configurações.'}</p>
              <span className="muted">{style} • FULL HD</span>
            </div>
            <div className="controls">
              <button className="round" onClick={() => setPlaying(!playing)}>
                {playing ? <Pause size={18}/> : <Play size={18}/>}
              </button>
              <span className="muted">{playing ? 'Reprodução simulada' : 'Prévia do projeto'}</span>
            </div>
          </div>

          <div className="panel timeline">
            <h3><Clock3 size={17} className="purple"/> Linha do tempo</h3>
            <div className="track">
              <div className="trackhead">
                <span>{scene.name}</span>
                <span>{progress}s / {duration}s</span>
              </div>
              <input type="range" min="0" max={duration} value={Math.min(progress,duration)} onChange={e => setProgress(Number(e.target.value))}/>
            </div>
            <div className="track">
              <div className="trackhead"><span>Camadas do projeto</span><span>{layers.length} itens</span></div>
              <div style={{height:7,background:'#7658cb',borderRadius:8,width:'100%'}}/>
            </div>
          </div>
        </section>

        <aside className="panel">
          <h3><Settings size={17} className="purple"/> Configurações</h3>
          <label className="muted">Estilo visual</label>
          <div className="tabs">
            <button className={`tab ${style === '2D' ? 'active' : ''}`} onClick={() => setStyle('2D')}>2D</button>
            <button className={`tab ${style === '3D' ? 'active' : ''}`} onClick={() => setStyle('3D')}>3D</button>
          </div>

          <label className="muted">Nome da cena</label>
          <input className="field" value={scene.title} onChange={e => updateScene('title',e.target.value)}/>

          <label className="muted">Descrição da cena</label>
          <textarea className="field" value={scene.prompt} onChange={e => updateScene('prompt',e.target.value)} placeholder="Descreva o que acontece nesta cena..."/>

          <label className="muted">Duração total</label>
          <select className="field" value={duration} onChange={e => setDuration(Number(e.target.value))}>
            <option value={15}>15 segundos</option>
            <option value={30}>30 segundos</option>
            <option value={60}>1 minuto</option>
            <option value={180}>3 minutos</option>
            <option value={300}>5 minutos</option>
            <option value={600}>10 minutos</option>
            <option value={1200}>20 minutos</option>
          </select>

          <label className="muted">Resolução</label>
          <div className="field">Full HD — 1080p</div>

          <button className="generate" onClick={() => setStatus('Projeto preparado. O motor de renderização ainda precisa ser conectado.')}>
            <Sparkles size={17}/> Preparar vídeo
          </button>

          <h3 style={{marginTop:24}}><Layers size={17} className="purple"/> Camadas</h3>
          {layers.map(layer => (
            <div className="layer" key={layer.id}>
              <span>{layer.type}: {layer.name}</span>
              <span>
                <button onClick={() => setLayers(old => old.map(l => l.id === layer.id ? {...l,visible:!l.visible} : l))}>{layer.visible ? 'Visível' : 'Oculta'}</button>
                <button onClick={() => setLayers(old => old.filter(l => l.id !== layer.id))}><Trash2 size={14}/></button>
              </span>
            </div>
          ))}
        </aside>
      </div>

      <p className="status">{status}</p>
      <footer className="bottom">ESTÚDIO IA © 2026 — AMBIENTE DE CRIAÇÃO</footer>
    </main>
  );
}
