import React, { useState } from 'react';
import {
  DURACAO_MAXIMA_CENA,
  DURACAO_MINIMA_CENA,
  DURACAO_PADRAO_CENA,
  limitarDuracao,
  moverItem,
  normalizarDuracoes
} from './sceneUtils.js';
import { ACOES_ANIMACAO, EXPRESSOES_DISPONIVEIS } from './characterSchema.js';
import { PROPS_DISPONIVEIS } from './SceneProps.jsx';
import {
  criarHistoricoTimeline,
  aplicarAcaoTimeline,
  desfazerTimeline,
  refazerTimeline,
  dividirClipeNoTempo,
  ajustarVelocidadeClipe
} from './modules/editor/timelineEngine.js';
import { planejarDirecaoCenas } from './modules/direction/directorEngine.js';
import { auditarContinuidadeProjeto } from './modules/quality/continuityChecker.js';
import { MultitrackControlsBar } from './features/studio/MultitrackControlsBar.jsx';
import { CENARIOS_DETALHADOS, PLANOS_CAMERA, CLIMAS_CENARIO, HORARIOS_CENARIO } from './modules/worlds/detailedScenes.js';
import { clonarCenaComAjustes } from './modules/editor/proEditorOps.js';
import { EFEITOS_CODIGO } from './modules/vfx/postProcessing.js';
import { CATALOGO_ANIMAIS } from './modules/characters/animalsCatalog.js';
import { CATALOGO_OBJETOS } from './modules/worlds/objectsCatalog.js';

export default function EditorCenas({
  cenas = [],
  personagens = [],
  onChange,
  sceneDurations = [],
  onDurationsChange
}) {
  const [enviandoImagem, setEnviandoImagem] = useState(null);
  const [mensagemImagem, setMensagemImagem] = useState({});
  const [historico, setHistorico] = useState(() => criarHistoricoTimeline({ clips: cenas }));

  function duracoesAlinhadas() {
    return normalizarDuracoes(sceneDurations, cenas.length, DURACAO_PADRAO_CENA);
  }

  function atualizarCena(indice, campo, valor) {
    const novas = cenas.map((cena, i) => (i === indice ? { ...cena, [campo]: valor } : cena));
    setHistorico(prev => aplicarAcaoTimeline(
      prev.presente.clips.length === cenas.length ? prev : criarHistoricoTimeline({ clips: cenas }),
      { clips: novas }
    ));
    onChange(novas);
  }

  function handleDesfazer() {
    if (!historico.passado.length) return;
    const novo = desfazerTimeline(historico);
    setHistorico(novo);
    if (Array.isArray(novo.presente.clips)) onChange(novo.presente.clips);
  }

  function handleRefazer() {
    if (!historico.futuro.length) return;
    const novo = refazerTimeline(historico);
    setHistorico(novo);
    if (Array.isArray(novo.presente.clips)) onChange(novo.presente.clips);
  }

  function handleAutoDirigir() {
    if (!cenas.length) return;
    const dirigidas = planejarDirecaoCenas(cenas);
    setHistorico(prev => aplicarAcaoTimeline(
      prev.presente.clips.length === cenas.length ? prev : criarHistoricoTimeline({ clips: cenas }),
      { clips: dirigidas }
    ));
    onChange(dirigidas);
    if (onDurationsChange) {
      onDurationsChange(dirigidas.map(c => limitarDuracao(c.durationInSeconds, DURACAO_PADRAO_CENA)));
    }
  }

  function alternarPersonagemCena(indice, personagemId) {
    const cena = cenas[indice];
    const todosIds = personagens.map(p => p.id);
    const atuais = Array.isArray(cena.characterIds) && cena.characterIds.length
      ? cena.characterIds
      : todosIds;
    const nova = atuais.includes(personagemId)
      ? atuais.filter(id => id !== personagemId)
      : [...atuais, personagemId];
    atualizarCena(indice, 'characterIds', nova);
  }

  function alternarPropCena(indice, propId) {
    const cena = cenas[indice];
    const atuais = Array.isArray(cena.props) ? cena.props : [];
    const nova = atuais.includes(propId)
      ? atuais.filter(id => id !== propId)
      : [...atuais, propId];
    atualizarCena(indice, 'props', nova);
  }

  function prepararImagem(arquivo) {
    return new Promise((resolve, reject) => {
      if (!arquivo) {
        reject(new Error('Nenhum arquivo selecionado.'));
        return;
      }
      const leitor = new FileReader();
      leitor.onload = () => {
        const imagem = new Image();
        imagem.onload = () => {
          const limite = 1280;
          const proporcao = Math.min(1, limite / Math.max(imagem.width, imagem.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(imagem.width * proporcao));
          canvas.height = Math.max(1, Math.round(imagem.height * proporcao));
          const ctx = canvas.getContext('2d');
          if (!ctx) return reject(new Error('Erro ao preparar imagem.'));
          ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        };
        imagem.onerror = () => reject(new Error('Formato inválido. Use JPG, PNG ou WEBP.'));
        imagem.src = leitor.result;
      };
      leitor.onerror = () => reject(new Error('Erro ao ler arquivo.'));
      leitor.readAsDataURL(arquivo);
    });
  }

  async function escolherImagem(indice, arquivo) {
    if (!arquivo) return;
    setEnviandoImagem(indice);
    try {
      const imagemPreparada = await prepararImagem(arquivo);
      onChange(
        cenas.map((cena, i) =>
          i === indice ? { ...cena, imageData: imagemPreparada, imageSource: 'upload' } : cena
        )
      );
      setMensagemImagem(atual => ({ ...atual, [indice]: 'Imagem adicionada com sucesso.' }));
    } catch (erro) {
      setMensagemImagem(atual => ({ ...atual, [indice]: erro.message || 'Erro ao carregar imagem.' }));
    } finally {
      setEnviandoImagem(null);
    }
  }

  function moverCena(indice, direcao) {
    const destino = indice + direcao;
    if (destino < 0 || destino >= cenas.length) return;
    onChange(moverItem(cenas, indice, direcao));
    if (onDurationsChange) {
      onDurationsChange(moverItem(duracoesAlinhadas(), indice, direcao));
    }
  }

  function duplicarCena(indice) {
    const novasCenas = clonarCenaComAjustes(cenas, indice, {
      name: `${cenas[indice]?.name || `Cena ${indice + 1}`} (cópia)`
    });
    const duracoes = duracoesAlinhadas();
    const novasDuracoes = [
      ...duracoes.slice(0, indice + 1),
      duracoes[indice] ?? 5,
      ...duracoes.slice(indice + 1)
    ];
    onChange(novasCenas);
    if (onDurationsChange) onDurationsChange(novasDuracoes);
  }

  function excluirCena(indice) {
    if (cenas.length <= 1) {
      alert('O vídeo precisa ter pelo menos uma cena.');
      return;
    }
    if (!window.confirm('Deseja excluir esta cena?')) return;
    onChange(cenas.filter((_, i) => i !== indice));
    if (onDurationsChange) {
      onDurationsChange(duracoesAlinhadas().filter((_, i) => i !== indice));
    }
  }

  function adicionarCena() {
    const id = globalThis.crypto?.randomUUID ? `cena-${crypto.randomUUID()}` : `cena-${Date.now()}`;
    const novaCena = {
      id,
      name: `Cena ${cenas.length + 1}`,
      description: '',
      dialogue: '',
      speakerId: personagens[0]?.id || '',
      characterIds: personagens.map(p => p.id),
      action: 'parado',
      expression: 'Feliz',
      characterRenderMode: 'rig_2d',
      camera: 'zoom_in',
      transicao: 'fade',
      props: [],
      background: '#141414',
      imageData: '',
      imageSource: '',
      legendaCustom: '',
      notaAudio: '',
      durationInSeconds: DURACAO_PADRAO_CENA
    };
    onChange([...cenas, novaCena]);
    if (onDurationsChange) {
      onDurationsChange([...duracoesAlinhadas(), DURACAO_PADRAO_CENA]);
    }
  }

  function dividirCenaAoMeio(indice) {
    const duracoes = duracoesAlinhadas();
    const durAtual = duracoes[indice];
    if (durAtual < 2) return;
    const cena = cenas[indice];
    const idBase = cena.id || `cena-${indice + 1}`;
    const clipes = [{ id: idBase, start: 0, duration: durAtual }];
    const [parteA, parteB] = dividirClipeNoTempo(clipes, idBase, durAtual / 2);
    if (!parteB) return;

    const novasCenas = [
      ...cenas.slice(0, indice),
      { ...cena, id: parteA.id, name: `${cena.name || `Cena ${indice + 1}`} (A)`, durationInSeconds: parteA.duration },
      { ...cena, id: parteB.id, name: `${cena.name || `Cena ${indice + 1}`} (B)`, durationInSeconds: parteB.duration },
      ...cenas.slice(indice + 1)
    ];
    const novasDuracoes = [
      ...duracoes.slice(0, indice),
      limitarDuracao(parteA.duration, DURACAO_PADRAO_CENA),
      limitarDuracao(parteB.duration, DURACAO_PADRAO_CENA),
      ...duracoes.slice(indice + 1)
    ];
    setHistorico(prev => aplicarAcaoTimeline(
      prev.presente.clips.length === cenas.length ? prev : criarHistoricoTimeline({ clips: cenas }),
      { clips: novasCenas }
    ));
    onChange(novasCenas);
    if (onDurationsChange) onDurationsChange(novasDuracoes);
  }

  function alterarVelocidadeCena(indice, velocidade) {
    const duracoes = duracoesAlinhadas();
    const cena = cenas[indice];
    const idBase = cena.id || `cena-${indice + 1}`;
    const [ajustado] = ajustarVelocidadeClipe(
      [{ id: idBase, duration: duracoes[indice], originalDuration: cena.originalDuration ?? duracoes[indice] }],
      idBase,
      velocidade
    );
    const novasCenas = cenas.map((c, i) => (
      i === indice
        ? { ...c, speed: ajustado.speed, originalDuration: ajustado.originalDuration, durationInSeconds: ajustado.duration }
        : c
    ));
    const novasDuracoes = duracoes.map((d, i) => (i === indice ? limitarDuracao(ajustado.duration, DURACAO_PADRAO_CENA) : d));
    setHistorico(prev => aplicarAcaoTimeline(
      prev.presente.clips.length === cenas.length ? prev : criarHistoricoTimeline({ clips: cenas }),
      { clips: novasCenas }
    ));
    onChange(novasCenas);
    if (onDurationsChange) onDurationsChange(novasDuracoes);
  }

  function alterarDuracao(indice, valor) {
    if (!onDurationsChange) return;
    const novasDuracoes = duracoesAlinhadas();
    novasDuracoes[indice] = limitarDuracao(valor, DURACAO_PADRAO_CENA);
    onDurationsChange(novasDuracoes);
  }

  const duracaoTotal = duracoesAlinhadas().reduce((a, b) => a + b, 0);
  const auditoria = auditarContinuidadeProjeto({
    scenes: cenas,
    sceneDurations: duracoesAlinhadas(),
    characters: personagens
  });

  return (
    <section className="ms-section" style={{ maxWidth: 920, margin: '0 auto' }}>
      <div className="ms-page-head">
        <div>
          <span className="ms-eyebrow">Timeline & Direção</span>
          <h2 className="ms-title">Editor de cenas</h2>
          <p className="ms-subtitle">
            Edite individualmente roteiro, personagens, orador (lip-sync), animações, objetos de cenário, câmera, duração, áudio e legendas.
          </p>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ms-btn-ghost"
              disabled={!historico.passado.length}
              onClick={handleDesfazer}
            >
              ↩ Desfazer ({historico.passado.length})
            </button>
            <button
              type="button"
              className="ms-btn-ghost"
              disabled={!historico.futuro.length}
              onClick={handleRefazer}
            >
              ↪ Refazer ({historico.futuro.length})
            </button>
            <button
              type="button"
              className="ms-btn-ghost"
              disabled={!cenas.length}
              onClick={handleAutoDirigir}
              title="Reorganiza câmeras, transições e enquadramentos sem repetir movimentos seguidos"
            >
              🎬 Auto-dirigir cenas
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <div className="ms-badge">{cenas.length} cena(s) • {duracaoTotal.toFixed(1)}s</div>
          <div className="ms-badge" title="Auditoria local de continuidade e ritmo">
            Qualidade: {auditoria.score}/100
          </div>
        </div>
      </div>

      {auditoria.alertas.length > 0 && (
        <div className="ms-card" style={{ marginBottom: 14, borderColor: auditoria.resumo.erros > 0 ? 'rgba(239,68,68,0.45)' : 'rgba(250,204,21,0.35)' }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 6 }}>
            Auditoria de continuidade ({auditoria.resumo.erros} erro(s), {auditoria.resumo.avisos} aviso(s))
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, color: '#d4d4d8', display: 'grid', gap: 4 }}>
            {auditoria.alertas.slice(0, 6).map((a, idx) => (
              <li key={idx}>{a.mensagem}</li>
            ))}
          </ul>
        </div>
      )}

      {cenas.map((cena, indice) => {
        const idsCena = Array.isArray(cena.characterIds) && cena.characterIds.length
          ? cena.characterIds
          : personagens.map(p => p.id);
        const propsCena = Array.isArray(cena.props) ? cena.props : [];

        return (
          <article key={cena.id || indice} className="ms-card" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="ms-badge light">Cena {indice + 1}</span>
                <strong style={{ fontSize: 16 }}>{cena.name || `Cena ${indice + 1}`}</strong>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button type="button" className="ms-pill" disabled={indice === 0} onClick={() => moverCena(indice, -1)}>↑</button>
                <button type="button" className="ms-pill" disabled={indice === cenas.length - 1} onClick={() => moverCena(indice, 1)}>↓</button>
                <select
                  className="ms-pill"
                  title="Velocidade da cena"
                  value={cena.speed || 1}
                  onChange={e => alterarVelocidadeCena(indice, Number(e.target.value))}
                >
                  <option value={0.5}>0.5x</option>
                  <option value={1}>1x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2x</option>
                </select>
                <button type="button" className="ms-pill" title="Dividir cena em duas partes iguais" onClick={() => dividirCenaAoMeio(indice)}>✂ Dividir</button>
                <button type="button" className="ms-pill" title="Duplicar cena" onClick={() => duplicarCena(indice)}>⧉ Duplicar</button>
                <button type="button" className="ms-pill" style={{ color: '#fca5a5', borderColor: 'rgba(239,68,68,0.4)' }} onClick={() => excluirCena(indice)}>Excluir</button>
              </div>
            </div>

            <div className="ms-row-2">
              <div>
                <label className="ms-label">Nome da cena</label>
                <input className="ms-input" value={cena.name || ''} onChange={e => atualizarCena(indice, 'name', e.target.value)} />
              </div>
              <div>
                <label className="ms-label">Duração (segundos)</label>
                <input
                  type="number"
                  className="ms-input"
                  min={DURACAO_MINIMA_CENA}
                  max={DURACAO_MAXIMA_CENA}
                  value={limitarDuracao(sceneDurations[indice] ?? cena.durationInSeconds, DURACAO_PADRAO_CENA)}
                  onChange={e => alterarDuracao(indice, e.target.value)}
                />
              </div>
            </div>

            <label className="ms-label">Descrição e narração</label>
            <textarea
              className="ms-textarea"
              rows={3}
              value={cena.description || ''}
              onChange={e => atualizarCena(indice, 'description', e.target.value)}
              placeholder="Descreva visualmente o que acontece nesta cena..."
            />

            <div className="ms-row-2">
              <div>
                <label className="ms-label">Personagem que fala (lip-sync)</label>
                <select
                  className="ms-select"
                  value={cena.speakerId || ''}
                  onChange={e => atualizarCena(indice, 'speakerId', e.target.value)}
                >
                  <option value="">Detectar pelo nome na fala</option>
                  {personagens.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Expressão emocional</label>
                <select
                  className="ms-select"
                  value={cena.expression || ''}
                  onChange={e => atualizarCena(indice, 'expression', e.target.value)}
                >
                  <option value="">Padrão do personagem</option>
                  {EXPRESSOES_DISPONIVEIS.map(exp => (
                    <option key={exp} value={exp}>{exp}</option>
                  ))}
                </select>
              </div>
            </div>

            <label className="ms-label">Fala / diálogo</label>
            <textarea
              className="ms-textarea"
              rows={2}
              value={cena.dialogue || ''}
              onChange={e => atualizarCena(indice, 'dialogue', e.target.value)}
              placeholder="Nome: escreva a fala aqui..."
            />

            {personagens.length > 0 && (
              <div style={{ marginBottom: 14 }}>
                <label className="ms-label">Personagens nesta cena</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {personagens.map(p => {
                    const ativo = idsCena.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`ms-pill ${ativo ? 'active' : ''}`}
                        onClick={() => alternarPersonagemCena(indice, p.id)}
                      >
                        {ativo ? '✓ ' : ''}{p.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="ms-row-2">
              <div>
                <label className="ms-label">Ação / animação</label>
                <select className="ms-select" value={cena.action || 'parado'} onChange={e => atualizarCena(indice, 'action', e.target.value)}>
                  {ACOES_ANIMACAO.map(a => (
                    <option key={a.id} value={a.id}>{a.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Modo do personagem na cena</label>
                <select
                  className="ms-select"
                  value={cena.characterRenderMode || 'rig_2d'}
                  onChange={e => atualizarCena(indice, 'characterRenderMode', e.target.value)}
                >
                  <option value="rig_2d">2D Articulado (rápido)</option>
                  <option value="rig_3d">3D Real (Three.js/WebGL — ~3× mais lento em CPU)</option>
                  <option value="imagem_ia">Imagem IA / estática (retrato)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="ms-label">Motor / estilo desta cena</label>
              <select
                className="ms-select"
                value={cena.motor || ''}
                onChange={e => atualizarCena(indice, 'motor', e.target.value)}
              >
                <option value="">Automático (seguir projeto)</option>
                <option value="rig_2d">Animação 2D articulada</option>
                <option value="rig_3d">Animação 3D real (WebGL)</option>
                <option value="educativo">Educativo (capítulo + pontos)</option>
                <option value="cinematografico">Cinematográfico (editorial)</option>
                <option value="social_vertical">Vertical social (Shorts/Reels)</option>
              </select>
            </div>

            <div>
              <label className="ms-label">Gradação de cor</label>
              <select
                className="ms-select"
                value={cena.colorGrade || 'limpo'}
                onChange={e => atualizarCena(indice, 'colorGrade', e.target.value)}
              >
                <option value="limpo">Original</option>
                <option value="pb_estudio">P&B Estúdio</option>
                <option value="noir_dramatico">Noir Dramático</option>
                <option value="cinema_quente">Cinema Quente</option>
                <option value="frio_scifi">Sci-Fi Frio</option>
              </select>
            </div>

            <div className="ms-row-2">
              <div>
                <label className="ms-label">Movimento de câmera</label>
                <select className="ms-select" value={cena.camera || 'zoom_in'} onChange={e => atualizarCena(indice, 'camera', e.target.value)}>
                  <option value="zoom_in">Aproximar (Zoom in)</option>
                  <option value="zoom_out">Afastar (Zoom out)</option>
                  <option value="pan_esquerda">Pan esquerda</option>
                  <option value="pan_direita">Pan direita</option>
                  <option value="tracking">Tracking lateral</option>
                  <option value="drama_push">Drama push (intenso)</option>
                  <option value="estatico">Câmera estática</option>
                </select>
              </div>
              <div>
                <label className="ms-label">Transição</label>
                <select className="ms-select" value={cena.transicao || 'fade'} onChange={e => atualizarCena(indice, 'transicao', e.target.value)}>
                  <option value="fade">Fade suave</option>
                  <option value="corte">Corte seco</option>
                  <option value="zoom">Zoom</option>
                </select>
              </div>
            </div>

            <div className="ms-row-2" style={{ marginBottom: 14 }}>
              <div>
                <label className="ms-label">Animal 3D (opcional)</label>
                <select className="ms-select" value={cena.animal || ''} onChange={e => atualizarCena(indice, 'animal', e.target.value)}>
                  <option value="">Nenhum</option>
                  <option value="cao">Cão</option>
                  <option value="gato">Gato</option>
                  <option value="cavalo">Cavalo</option>
                  <option value="passaro">Pássaro</option>
                </select>
              </div>
              <div>
                <label className="ms-label">Veículo 3D (opcional)</label>
                <select className="ms-select" value={cena.veiculo || ''} onChange={e => atualizarCena(indice, 'veiculo', e.target.value)}>
                  <option value="">Nenhum</option>
                  <option value="carro">Carro</option>
                </select>
              </div>
              <div>
                <label className="ms-label">Clima 3D (opcional)</label>
                <select className="ms-select" value={cena.clima || ''} onChange={e => atualizarCena(indice, 'clima', e.target.value)}>
                  <option value="">Limpo</option>
                  <option value="chuva">Chuva</option>
                  <option value="neve">Neve</option>
                </select>
              </div>
              <div>
                <label className="ms-label">Multidão 3D</label>
                <select className="ms-select" value={Number(cena.multidao) || 0} onChange={e => atualizarCena(indice, 'multidao', Number(e.target.value) || 0)}>
                  <option value={0}>Sem multidão</option>
                  <option value={4}>Pequena (4)</option>
                  <option value={8}>Média (8)</option>
                  <option value={12}>Grande (12)</option>
                </select>
              </div>
              <div>
                <label className="ms-label">Período do dia</label>
                <select className="ms-select" value={cena.periodoDia || 'dia'} onChange={e => atualizarCena(indice, 'periodoDia', e.target.value)}>
                  <option value="dia">Dia</option>
                  <option value="entardecer">Entardecer</option>
                  <option value="noite">Noite</option>
                </select>
              </div>
              <div>
                <label className="ms-label">Período</label>
                <select className="ms-select" value={cena.periodoDia || 'dia'} onChange={e => atualizarCena(indice, 'periodoDia', e.target.value)}>
                  {HORARIOS_CENARIO.map(h => (
                    <option key={h} value={h}>{h.charAt(0).toUpperCase() + h.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Clima</label>
                <select className="ms-select" value={cena.climaCenario || 'limpo'} onChange={e => atualizarCena(indice, 'climaCenario', e.target.value)}>
                  {CLIMAS_CENARIO.map(c => (
                    <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Efeito por código</label>
                <select className="ms-select" value={cena.efeitoCodigo || 'nenhum'} onChange={e => atualizarCena(indice, 'efeitoCodigo', e.target.value)}>
                  {EFEITOS_CODIGO.map(ef => (
                    <option key={ef.id} value={ef.id}>{ef.simbolo ? `${ef.simbolo} ` : ''}{ef.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Animal na cena</label>
                <select className="ms-select" value={cena.animalId || ''} onChange={e => atualizarCena(indice, 'animalId', e.target.value)}>
                  <option value="">Nenhum</option>
                  {CATALOGO_ANIMAIS.map(a => (
                    <option key={a.id} value={a.id}>{a.emoji} {a.nome}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Objeto / Veículo</label>
                <select className="ms-select" value={cena.objetoId || ''} onChange={e => atualizarCena(indice, 'objetoId', e.target.value)}>
                  <option value="">Nenhum</option>
                  {CATALOGO_OBJETOS.map(o => (
                    <option key={o.id} value={o.id}>{o.emoji} {o.nome}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Cenário detalhado</label>
                <select className="ms-select" value={cena.cenarioDetalhado || ''} onChange={e => atualizarCena(indice, 'cenarioDetalhado', e.target.value)}>
                  <option value="">Automático (pelo texto)</option>
                  {Object.values(CENARIOS_DETALHADOS).map(c => (
                    <option key={c.id} value={c.id}>{c.nome}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Plano de câmera</label>
                <select className="ms-select" value={cena.planoCamera || 'plano_medio'} onChange={e => atualizarCena(indice, 'planoCamera', e.target.value)}>
                  {Object.values(PLANOS_CAMERA).map(pl => (
                    <option key={pl.id} value={pl.id}>{pl.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Emoção inicial (arco)</label>
                <select className="ms-select" value={cena.emocaoInicio || ''} onChange={e => atualizarCena(indice, 'emocaoInicio', e.target.value)}>
                  <option value="">Usar expressão fixa</option>
                  {EXPRESSOES_DISPONIVEIS.map(ex => (
                    <option key={`ini-${ex.id || ex}`} value={ex.id || ex}>{ex.label || ex}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="ms-label">Emoção final (arco)</label>
                <select className="ms-select" value={cena.emocaoFim || ''} onChange={e => atualizarCena(indice, 'emocaoFim', e.target.value)}>
                  <option value="">Usar expressão fixa</option>
                  {EXPRESSOES_DISPONIVEIS.map(ex => (
                    <option key={`fim-${ex.id || ex}`} value={ex.id || ex}>{ex.label || ex}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label className="ms-label">Objetos e elementos do cenário (opcional — se vazio, detecta pelo texto)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {PROPS_DISPONIVEIS.map(pr => {
                  const ativo = propsCena.includes(pr.id);
                  return (
                    <button
                      key={pr.id}
                      type="button"
                      className={`ms-pill ${ativo ? 'active' : ''}`}
                      onClick={() => alternarPropCena(indice, pr.id)}
                    >
                      {ativo ? '✓ ' : ''}{pr.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="ms-row-2">
              <div>
                <label className="ms-label">Legenda personalizada (opcional)</label>
                <input
                  className="ms-input"
                  value={cena.legendaCustom || ''}
                  onChange={e => atualizarCena(indice, 'legendaCustom', e.target.value)}
                  placeholder="Substitui o texto automático no vídeo e SRT"
                />
              </div>
              <div>
                <label className="ms-label">Nota de música / SFX</label>
                <input
                  className="ms-input"
                  value={cena.notaAudio || ''}
                  onChange={e => atualizarCena(indice, 'notaAudio', e.target.value)}
                  placeholder="Ex.: vento, passos, impacto suave..."
                />
              </div>
            </div>

            <div className="ms-card-inset" style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
              <div>
                <label className="ms-label">Cor base do cenário</label>
                <input
                  type="color"
                  value={cena.background || '#141414'}
                  onChange={e => atualizarCena(indice, 'background', e.target.value)}
                  style={{ width: 64, height: 38, border: '1px solid #404040', borderRadius: 6, background: '#050505' }}
                />
              </div>

              <div style={{ flex: 1, minWidth: 200 }}>
                <label className="ms-label">Imagem de fundo da cena (opcional)</label>
                {cena.imageData ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <img src={cena.imageData} alt={`Cena ${indice + 1}`} style={{ width: 88, height: 50, objectFit: 'cover', borderRadius: 6 }} />
                    <button
                      type="button"
                      className="ms-btn ms-btn-danger"
                      onClick={() => onChange(cenas.map((c, i) => (i === indice ? { ...c, imageData: '', imageSource: '' } : c)))}
                    >
                      Remover
                    </button>
                  </div>
                ) : (
                  <label className="ms-btn ms-btn-secondary" style={{ cursor: 'pointer' }}>
                    {enviandoImagem === indice ? 'Carregando...' : 'Escolher imagem'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={enviandoImagem !== null}
                      onChange={e => { escolherImagem(indice, e.currentTarget.files?.[0]); e.currentTarget.value = ''; }}
                      style={{ display: 'none' }}
                    />
                  </label>
                )}
                {mensagemImagem[indice] && <p className="ms-help" style={{ marginTop: 6 }}>{mensagemImagem[indice]}</p>}
              </div>
            </div>
          </article>
        );
      })}

      <MultitrackControlsBar
        cenas={cenas}
        sceneDurations={sceneDurations}
        onChange={onChange}
        onDurationsChange={onDurationsChange}
      />

      <button type="button" className="ms-btn ms-btn-primary ms-btn-block" onClick={adicionarCena}>
        + Adicionar nova cena
      </button>
    </section>
  );
}
