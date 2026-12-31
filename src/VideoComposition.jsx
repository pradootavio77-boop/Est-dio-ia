import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  useCurrentFrame,
  useVideoConfig
} from 'remotion';
import Character2DRig from './Character2DRig.jsx';
import Scene3DStage from './Scene3DStage.jsx';
import SceneProps, { detectarPropsDaCena } from './SceneProps.jsx';
import { identificarOrador } from './characterSchema.js';
import { resolverTipoVideo } from './videoTemplates.js';
import { obterFiltroCor, gerarParticulasDeterministicas } from './modules/vfx/postProcessing.js';
import { interpolarEmocaoCena } from './modules/animation/actingEngine.js';
import { construirCenarioPorDescricao } from './modules/worlds/worldBuilder.js';
import { aplicarPeriodoDiaNoite, calcularTransformCamera, resolverCenarioDetalhado, segmentarLegendaPalavraPorPalavra } from './modules/worlds/detailedScenes.js';
import { EFEITOS_CODIGO } from './modules/vfx/postProcessing.js';
import { obterAnimalPorId } from './modules/characters/animalsCatalog.js';
import { obterObjetoPorId } from './modules/worlds/objectsCatalog.js';
import { calcularVolumeMusicaComDucking, extrairJanelasVozDasCenas } from './modules/audio/audioMixer.js';

function AudioClipTrack({ clip, janelasVoz = [], fps = 30 }) {
  const frame = useCurrentFrame();
  const baseVolume = Number.isFinite(Number(clip.volume)) ? Number(clip.volume) : 1;
  const total = Math.max(1, Number(clip.durationInFrames) || 1);
  const fadeIn = Math.max(0, Math.min(Number(clip.fadeInFrames) || 0, total));
  const fadeOut = Math.max(0, Math.min(Number(clip.fadeOutFrames) || 0, total));

  const ehMusica = clip.tipo === 'musica' || clip.kind === 'music' || clip.role === 'music';
  const tempoGlobalSeg = ((Number(clip.fromFrame) || 0) + frame) / Math.max(1, fps);
  const volumeBaseEfetivo = ehMusica && janelasVoz.length > 0
    ? calcularVolumeMusicaComDucking({
        tempoSegundos: tempoGlobalSeg,
        janelasVoz,
        volumeNormal: baseVolume,
        volumeDucking: Math.min(baseVolume, Math.max(0.05, baseVolume * 0.34))
      })
    : baseVolume;

  let mult = 1;
  if (fadeIn > 0 && frame < fadeIn) {
    mult = frame / fadeIn;
  }
  if (fadeOut > 0 && frame > total - fadeOut) {
    mult = Math.min(mult, Math.max(0, (total - frame) / fadeOut));
  }

  return <Audio src={clip.src} volume={Math.max(0, volumeBaseEfetivo * mult)} />;
}

function WeatherOverlay({ tipo, frame, fps }) {
  if (!tipo || tipo === 'poeira') return null;
  const particulas = gerarParticulasDeterministicas({
    tipo,
    quantidade: tipo === 'chuva' ? 42 : 26,
    frame,
    fps
  });
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 4 }}>
      {particulas.map(p => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.xPct}%`,
            top: `${p.yPct}%`,
            width: tipo === 'chuva' ? 1.5 : p.size * 2,
            height: tipo === 'chuva' ? 18 : p.size * 2,
            borderRadius: tipo === 'chuva' ? 1 : '50%',
            background: '#f4f4f5',
            opacity: p.opacity,
            transform: tipo === 'chuva' ? 'rotate(12deg)' : undefined
          }}
        />
      ))}
    </div>
  );
}

/** Partículas atmosféricas determinísticas para estética cinematográfica P&B. */
function StudioDustMotes({ frame, fps }) {
  const t = frame / Math.max(1, fps);
  const motes = [
    { x: 14, y: 24, r: 2.2, sp: 0.45, op: 0.24 },
    { x: 26, y: 58, r: 1.8, sp: 0.35, op: 0.18 },
    { x: 38, y: 31, r: 2.6, sp: 0.52, op: 0.22 },
    { x: 47, y: 18, r: 1.6, sp: 0.38, op: 0.28 },
    { x: 54, y: 42, r: 2.4, sp: 0.41, op: 0.19 },
    { x: 63, y: 28, r: 1.9, sp: 0.48, op: 0.25 },
    { x: 74, y: 52, r: 2.5, sp: 0.33, op: 0.17 },
    { x: 83, y: 22, r: 1.7, sp: 0.44, op: 0.22 },
    { x: 91, y: 48, r: 2.1, sp: 0.37, op: 0.16 },
    { x: 19, y: 71, r: 1.5, sp: 0.49, op: 0.15 },
    { x: 68, y: 69, r: 2.0, sp: 0.42, op: 0.15 }
  ];

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }}>
      {motes.map((m, i) => {
        const dx = Math.sin(t * m.sp + i * 1.7) * 18;
        const dy = Math.cos(t * m.sp * 0.8 + i * 2.3) * 14;
        const pulse = 0.72 + Math.sin(t * 1.4 + i) * 0.28;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${m.x}%`,
              top: `${m.y}%`,
              width: m.r * 2,
              height: m.r * 2,
              borderRadius: '50%',
              background: '#ffffff',
              opacity: m.op * pulse,
              transform: `translate(${dx}px, ${dy}px)`,
              boxShadow: '0 0 8px rgba(255,255,255,0.65)'
            }}
          />
        );
      })}
    </div>
  );
}

/**
 * Composição multiestilos P&B do MOTION STUDIO (16:9, 9:16 e 1:1 / 30fps):
 * - rig_2d: personagens articulados hierárquicos (cotovelos/joelhos/lip-sync seletivo)
 * - rig_3d: personagens e cenários 3D REAIS via Three.js/WebGL (Scene3DStage)
 * - cinematografico: enquadramento editorial widescreen com narrativa dramática
 * - educativo: cartão de tópico/capítulo + lista didática de pontos-chave
 * - social_vertical: layout 9:16 de alto impacto para Shorts, Reels e TikTok
 */
export default function VideoComposition({
  title = 'MOTION STUDIO',
  characters = [],
  scenes = [],
  sceneDurations = [],
  audioClips = [],
  subtitles = [],
  showSubtitles = true,
  background = '#0a0a0a',
  estiloVisual = '',
  videoType = 'animacao_2d',
  motor = '',
  sceneNumber = null,
  totalScenes = null,
  colorGrade = 'limpo'
}) {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, width, height } = useVideoConfig();

  const isVertical = height > width;
  const isSquare = width === height;
  const tipoDef = resolverTipoVideo(videoType);

  const duracoes = scenes.map((s, i) => Math.max(1, Number(sceneDurations[i] ?? s?.durationInSeconds) || 5));
  let sceneIndex = 0;
  let sceneStartFrame = 0;
  let framesPerScene = duracoes[0] * fps;

  if (scenes.length) {
    let acumulado = 0;
    for (let i = 0; i < scenes.length; i += 1) {
      const f = Math.round(duracoes[i] * fps);
      if (frame < acumulado + f || i === scenes.length - 1) {
        sceneIndex = i;
        sceneStartFrame = acumulado;
        framesPerScene = Math.max(1, f);
        break;
      }
      acumulado += f;
    }
  } else {
    framesPerScene = Math.max(1, durationInFrames);
  }

  const activeScene = scenes[sceneIndex] || {
    name: title,
    description: '',
    dialogue: '',
    action: 'parado',
    camera: 'zoom_in',
    transicao: 'fade',
    background
  };
  const prevScene = sceneIndex > 0 ? scenes[sceneIndex - 1] : null;
  const prevFramesPerScene = sceneIndex > 0 ? Math.max(1, Math.round(duracoes[sceneIndex - 1] * fps)) : framesPerScene;

  const sceneFrame = Math.max(0, frame - sceneStartFrame);
  const progress = Math.min(1, sceneFrame / Math.max(1, framesPerScene));
  const globalProgress = Math.min(1, frame / Math.max(1, durationInFrames));

  const motorAtivo = activeScene?.motor || (activeScene?.characterRenderMode === 'rig_3d' ? 'rig_3d' : '') || motor || tipoDef.motor || 'rig_2d';
  const modoPersonagem = activeScene?.characterRenderMode || (motorAtivo === 'rig_3d' ? 'rig_3d' : 'rig_2d');
  const usarPalco3D = motorAtivo === 'rig_3d' || modoPersonagem === 'rig_3d';
  const isEducativo = motorAtivo === 'educativo';
  const isCinematografico = motorAtivo === 'cinematografico';
  const isSocialVertical = motorAtivo === 'social_vertical' || isVertical;

  // Filtra apenas os personagens selecionados para esta cena (se definido)
  const charsVisiveis = Array.isArray(activeScene?.characterIds)
    ? characters.filter(c => activeScene.characterIds.includes(c.id))
    : characters;

  // Orador real desta cena: evita todos os personagens movendo a boca ao mesmo tempo
  const oradorId = identificarOrador(activeScene, charsVisiveis);
  const dialogueText = String(activeScene?.dialogue || '');
  const speakerMatch = dialogueText.match(/^([^:\n]{1,40}):\s+([\s\S]+)$/);
  const speakerLabel = speakerMatch ? speakerMatch[1].trim() : '';
  const dialogueBody = speakerMatch ? speakerMatch[2].trim() : dialogueText;

  const sceneText = [activeScene?.name, activeScene?.description, activeScene?.dialogue]
    .join(' ')
    .toLowerCase();

  const baseAction = activeScene?.action ||
    (/correndo|correr|fugindo/.test(sceneText)
      ? 'correr'
      : /andando|caminhando/.test(sceneText)
        ? 'andar'
        : /comemor/.test(sceneText)
          ? 'comemorar'
          : /sentad/.test(sceneText)
            ? 'sentar'
            : dialogueText
              ? 'conversar'
              : 'parado');

  const transicao = activeScene?.transicao || 'fade';
  const cameraTipo = activeScene?.camera || (isCinematografico ? 'drama_push' : isEducativo ? 'estatico' : 'zoom_in');

  // === TRANSIÇÃO SUAVE EM CROSS-DISSOLVE (ELIMINA QUADRO PRETO) ===
  const TRANSITION_FRAMES = 12;
  const inCrossDissolve = Boolean(prevScene) && transicao !== 'corte' && sceneFrame < TRANSITION_FRAMES;
  const dissolveAlpha = inCrossDissolve
    ? interpolate(sceneFrame, [0, TRANSITION_FRAMES], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic)
      })
    : 1;

  // Entrada sutil na cena 1 sem nunca partir de preto absoluto
  const introOpacity = sceneIndex === 0 && transicao !== 'corte' && sceneFrame < 10
    ? interpolate(sceneFrame, [0, 10], [0.88, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : 1;

  const contentOpacity = inCrossDissolve ? dissolveAlpha : introOpacity;

  const zoomBase = cameraTipo === 'zoom_out'
    ? interpolate(sceneFrame, [0, framesPerScene], [1.16, 0.98], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) })
    : cameraTipo === 'drama_push'
      ? interpolate(sceneFrame, [0, framesPerScene], [1.0, 1.24], { extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) })
      : cameraTipo === 'estatico'
        ? 1
        : interpolate(sceneFrame, [0, framesPerScene], [0.97, 1.1], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });

  const zoomTransicao = transicao === 'zoom'
    ? interpolate(sceneFrame, [0, 14], [0.9, 1], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) })
    : 1;

  const zoom = zoomBase * zoomTransicao;

  const cameraX = cameraTipo === 'pan_esquerda'
    ? interpolate(sceneFrame, [0, framesPerScene], [48, -48], { extrapolateRight: 'clamp' })
    : cameraTipo === 'pan_direita'
      ? interpolate(sceneFrame, [0, framesPerScene], [-48, 48], { extrapolateRight: 'clamp' })
      : cameraTipo === 'tracking'
        ? interpolate(sceneFrame, [0, framesPerScene], [-64, 64], { extrapolateRight: 'clamp' })
        : cameraTipo === 'estatico'
          ? 0
          : Math.sin(sceneFrame / 58) * 9;

  const cameraY = cameraTipo === 'estatico' ? 0 : Math.cos(sceneFrame / 68) * 4;

  const deslocamentoPalco = baseAction === 'correr'
    ? interpolate(progress, [0, 1], [-170, 170])
    : baseAction === 'andar'
      ? interpolate(progress, [0, 1], [-110, 110])
      : 0;

  const propsCena = detectarPropsDaCena(activeScene || {});
  const propsPrevCena = prevScene ? detectarPropsDaCena(prevScene) : [];
  const tempoAtualSeg = frame / Math.max(1, fps);
  const legendaExterna = Array.isArray(subtitles)
    ? subtitles.find(b => tempoAtualSeg >= b.inicio && tempoAtualSeg <= b.fim)?.texto
    : '';
  const legendaAtiva = showSubtitles
    ? (legendaExterna || activeScene?.legendaCustom || dialogueBody || '')
    : '';

  const cenarioBase = resolverCenarioDetalhado(activeScene?.cenarioDetalhado || `${activeScene?.name || ''} ${activeScene?.description || ''}`);
  const cenarioDetalhado = aplicarPeriodoDiaNoite(cenarioBase, activeScene?.periodoDia || 'dia');
  const efeitoCodigoInfo = activeScene?.efeitoCodigo && activeScene.efeitoCodigo !== 'nenhum'
    ? EFEITOS_CODIGO.find(e => e.id === activeScene.efeitoCodigo) || null
    : null;
  const animalCena = activeScene?.animalId ? obterAnimalPorId(activeScene.animalId) : null;
  const objetoCena = activeScene?.objetoId ? obterObjetoPorId(activeScene.objetoId) : null;
  const transformPlanoCamera = calcularTransformCamera({ plano: activeScene?.planoCamera || cenarioDetalhado?.planoPadrao || 'plano_medio', progresso: progress });
  const sceneBg = activeScene?.background || cenarioDetalhado?.gradienteFundo || background || '#0c0c10';
  const prevSceneBg = prevScene?.background || background || '#0c0c10';
  const barHeight = isVertical ? 64 : isCinematografico ? 78 : 48;
  const charHeight = isVertical ? 520 : isSquare ? 400 : 445;
  const resolutionLabel = `${Math.min(width, height) >= 2160 ? '4K' : '1080P'} • ${isVertical ? '9:16' : isSquare ? '1:1' : '16:9'} • ${fps}FPS`;
  const bulletsEducativos = Array.isArray(activeScene?.bullets) && activeScene.bullets.length
    ? activeScene.bullets
    : (activeScene?.description ? activeScene.description.split(/[•;\n]/).map(s => s.trim()).filter(Boolean) : []);

  return (
    <AbsoluteFill style={{ background: sceneBg, overflow: 'hidden', fontFamily: 'system-ui, -apple-system, sans-serif', filter: obterFiltroCor(activeScene?.colorGrade || colorGrade).cssFilter }}>
      {cenarioDetalhado && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', transform: transformPlanoCamera.cssTransform, transformOrigin: 'center center' }}>
          <div style={{ position: 'absolute', inset: -16, background: cenarioDetalhado.gradienteFundo, filter: `blur(${cenarioDetalhado.blurFundoPx}px)` }} />
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '28%', background: cenarioDetalhado.gradienteChao }} />
          <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(ellipse at 72% 18%, ${cenarioDetalhado.corLuzSolar} 0%, transparent 62%)` }} />
          <div style={{ position: 'absolute', left: '50%', bottom: isVertical ? '18%' : '12%', width: isVertical ? '54%' : '34%', height: isVertical ? 48 : 34, transform: 'translateX(-50%)', borderRadius: '50%', background: cenarioDetalhado.sombraChao, filter: 'blur(14px)' }} />
        </div>
      )}
      {/* Faixas de áudio com fade-in/fade-out e ducking automático (voz + música Sonic + SFX) */}
      {(() => {
        const janelasVoz = extrairJanelasVozDasCenas(scenes, Array.isArray(sceneDurations) ? sceneDurations : []);
        return audioClips.map((clip, index) => (
          <Sequence key={index} from={clip.fromFrame} durationInFrames={clip.durationInFrames}>
            <AudioClipTrack clip={clip} janelasVoz={janelasVoz} fps={fps} />
          </Sequence>
        ));
      })()}

      {/* Camada de cross-dissolve da cena anterior (evita qualquer quadro preto) */}
      {inCrossDissolve && prevScene && (
        <AbsoluteFill style={{ opacity: 1, pointerEvents: 'none', zIndex: 0 }}>
          <AbsoluteFill
            style={{
              background: `radial-gradient(circle at 50% 34%, rgba(255,255,255,0.18), transparent 56%), linear-gradient(180deg, ${prevSceneBg} 0%, #050507 100%)`
            }}
          />
          <SceneProps props={propsPrevCena} frame={prevFramesPerScene + sceneFrame} fps={fps} />
        </AbsoluteFill>
      )}

      {/* === MODO 3D REAL (Three.js / WebGL quadro a quadro) === */}
      {usarPalco3D ? (
        <AbsoluteFill style={{ opacity: contentOpacity, zIndex: 1 }}>
          <Scene3DStage
            characters={charsVisiveis}
            frame={sceneFrame}
            fps={fps}
            framesPerScene={framesPerScene}
            action={baseAction}
            expression={activeScene?.expression || 'Feliz'}
            oradorId={oradorId}
            dialogue={dialogueText}
            cameraTipo={cameraTipo}
            props={propsCena}
            animal={activeScene?.animal || ''}
            veiculo={activeScene?.veiculo || ''}
            clima={activeScene?.clima || ''}
            multidao={Number(activeScene?.multidao) || 0}
            periodoDia={activeScene?.periodoDia || 'dia'}
            emotionArc={activeScene?.emocaoInicio && activeScene?.emocaoFim ? interpolarEmocaoCena(activeScene.emocaoInicio, activeScene.emocaoFim, sceneFrame / Math.max(1, framesPerScene)) : null}
            width={width}
            height={height}
          />
        </AbsoluteFill>
      ) : (
        /* === MODO 2D / CINEMATOGRÁFICO / EDUCATIVO / SOCIAL === */
        <AbsoluteFill style={{ opacity: contentOpacity, zIndex: 1 }}>
          {/* Iluminação de estúdio cinematográfico (key light + halo sutil) */}
          <AbsoluteFill
            style={{
              background: isCinematografico
                ? `radial-gradient(ellipse 72% 58% at 50% 36%, rgba(255,255,255,0.28), transparent 64%), linear-gradient(180deg, ${sceneBg} 0%, #060609 74%, #020203 100%)`
                : `radial-gradient(ellipse 68% 54% at 50% 32%, rgba(255,255,255,0.22), transparent 62%), linear-gradient(180deg, ${sceneBg} 0%, #09090d 72%, #050507 100%)`
            }}
          />

          {/* Feixe volumétrico suave de holofote no centro do palco */}
          <div
            style={{
              position: 'absolute',
              top: -40,
              left: '50%',
              width: isVertical ? 820 : 1120,
              height: isVertical ? 1400 : 920,
              transform: 'translateX(-50%)',
              background: 'linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 48%, transparent 100%)',
              clipPath: 'polygon(36% 0%, 64% 0%, 96% 100%, 4% 100%)',
              pointerEvents: 'none'
            }}
          />

          {/* Imagem personalizada da cena (se anexada) */}
          {activeScene?.imageData && (
            <AbsoluteFill>
              <Img
                src={activeScene.imageData}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <AbsoluteFill style={{ background: 'rgba(0,0,0,0.34)' }} />
            </AbsoluteFill>
          )}

          {/* Textura sutil de película e profundidade */}
          <AbsoluteFill
            style={{
              opacity: 0.06,
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)',
              backgroundSize: '64px 64px'
            }}
          />

          {/* Cenários e objetos animados com parallax */}
          <SceneProps props={propsCena} frame={sceneFrame} fps={fps} />

          {/* Horizonte de palco e reflexo sutil no chão */}
          {!isEducativo && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: isVertical ? 410 : 235,
                background: 'linear-gradient(180deg, rgba(255,255,255,0.07) 0%, rgba(20,20,24,0.85) 6%, rgba(5,5,7,0.98) 100%)',
                borderTop: '1px solid rgba(255,255,255,0.16)',
                pointerEvents: 'none'
              }}
            />
          )}
        </AbsoluteFill>
      )}

      {/* Partículas atmosféricas suaves */}
      <StudioDustMotes frame={frame} fps={fps} />
      <WeatherOverlay
        tipo={activeScene?.weatherEffect || construirCenarioPorDescricao(`${activeScene?.name || ''} ${activeScene?.description || ''}`).efeitoParticulas}
        frame={frame}
        fps={fps}
      />

      {/* Vinheta cinematográfica */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at center, transparent 52%, rgba(0,0,0,0.56) 100%)',
          pointerEvents: 'none',
          zIndex: 2
        }}
      />

      {/* Barras cinematográficas + barra de progresso hairline */}
      <div style={{ position: 'absolute', top: 0, height: barHeight, width: '100%', background: '#000', zIndex: 5 }}>
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            height: 2,
            width: `${globalProgress * 100}%`,
            background: 'linear-gradient(90deg, rgba(255,255,255,0.28), rgba(255,255,255,0.95))'
          }}
        />
      </div>
      <div style={{ position: 'absolute', bottom: 0, height: barHeight, width: '100%', background: '#000', zIndex: 5 }} />

      {/* Cabeçalho discreto da cena */}
      <div
        style={{
          position: 'absolute',
          top: barHeight + 22,
          left: isVertical ? 48 : 64,
          right: isVertical ? 48 : 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          color: '#fff',
          zIndex: 4,
          opacity: contentOpacity
        }}
      >
        <div>
          <div style={{ fontSize: isVertical ? 18 : 15, letterSpacing: '0.24em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.68)', fontWeight: 600 }}>
            {title} • Cena {Number(activeScene?.sceneNumber || sceneNumber) || (sceneIndex + 1)}/{Number(activeScene?.totalScenes || totalScenes) || Math.max(1, scenes.length)}{usarPalco3D ? ' • 3D WEBGL' : estiloVisual ? ` • ${estiloVisual}` : ''}
          </div>
          <div style={{ fontSize: isVertical ? 48 : 44, fontWeight: 800, letterSpacing: '-0.025em', textShadow: '0 4px 20px rgba(0,0,0,0.85)', marginTop: 4, maxWidth: isVertical ? 960 : 1220 }}>
            {activeScene?.name || title}
          </div>
        </div>
        {!isVertical && (
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 14, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.65)', fontFamily: 'monospace' }}>
              {resolutionLabel}
            </div>
            <div style={{ fontSize: 12, letterSpacing: '0.18em', color: 'rgba(255,255,255,0.45)', fontFamily: 'monospace', marginTop: 4 }}>
              {motorAtivo.toUpperCase()} • {cameraTipo.replace(/_/g, ' ').toUpperCase()}
            </div>
          </div>
        )}
      </div>

      {/* === LAYOUT EDUCATIVO ESTRUTURADO === */}
      {isEducativo && !usarPalco3D && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: isVertical ? '260px 64px 340px' : '180px 100px 180px',
            boxSizing: 'border-box',
            zIndex: 3,
            opacity: contentOpacity
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: isVertical ? 'column' : 'row',
              gap: 56,
              width: '100%',
              maxWidth: 1620,
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div
              style={{
                flex: 1,
                background: 'rgba(14,14,19,0.86)',
                border: '1px solid rgba(255,255,255,0.22)',
                borderRadius: 24,
                padding: '44px 48px',
                boxShadow: '0 24px 64px rgba(0,0,0,0.65)'
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  padding: '6px 16px',
                  borderRadius: 999,
                  background: '#ffffff',
                  color: '#07070a',
                  fontSize: 14,
                  fontWeight: 800,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  marginBottom: 22
                }}
              >
                Capítulo {String(Number(activeScene?.sceneNumber || sceneNumber) || (sceneIndex + 1)).padStart(2, '0')}
              </div>
              <div style={{ fontSize: 42, fontWeight: 800, color: '#fff', lineHeight: 1.15, marginBottom: 24 }}>
                {activeScene?.name || title}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                {bulletsEducativos.slice(0, 4).map((item, idx) => {
                  const delay = idx * 8;
                  const op = interpolate(sceneFrame, [delay, delay + 14], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
                  const tx = interpolate(sceneFrame, [delay, delay + 14], [24, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
                  return (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 18,
                        opacity: op,
                        transform: `translateX(${tx}px)`,
                        color: 'rgba(255,255,255,0.92)',
                        fontSize: 28,
                        lineHeight: 1.35
                      }}
                    >
                      <span
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: '50%',
                          border: '1.5px solid rgba(255,255,255,0.6)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 17,
                          fontWeight: 700,
                          flexShrink: 0
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span>{item}</span>
                    </div>
                  );
                })}
              </div>
            </div>
            {charsVisiveis.length > 0 && (
              <div style={{ flexShrink: 0, filter: 'drop-shadow(0 18px 34px rgba(0,0,0,0.75))' }}>
                <Character2DRig
                  character={charsVisiveis[0]}
                  frame={sceneFrame}
                  fps={fps}
                  action={dialogueText ? 'conversar' : 'apontar'}
                  expression={activeScene?.expression || charsVisiveis[0].expression}
                  dialogue={dialogueText}
                  talking={Boolean(dialogueText)}
                  index={0}
                  facing={-1}
                  height={isVertical ? 400 : 450}
                  showLabel
                />
              </div>
            )}
          </div>
        </AbsoluteFill>
      )}

      {/* === LAYOUT CINEMATOGRÁFICO EDITORIAL (SEM RIG OBRIGATÓRIO) === */}
      {isCinematografico && !usarPalco3D && charsVisiveis.length === 0 && (
        <AbsoluteFill
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            padding: '0 140px',
            transform: `scale(${zoom})`,
            zIndex: 3,
            opacity: contentOpacity,
            textAlign: 'center'
          }}
        >
          <div style={{ fontSize: 16, letterSpacing: '0.42em', color: 'rgba(255,255,255,0.62)', textTransform: 'uppercase', marginBottom: 24 }}>
            {estiloVisual || 'NARRATIVA CINEMATOGRÁFICA'}
          </div>
          <div style={{ fontSize: isVertical ? 64 : 78, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.03em', lineHeight: 1.08, textShadow: '0 10px 40px rgba(0,0,0,0.85)' }}>
            {activeScene?.name || title}
          </div>
          {activeScene?.description && (
            <div style={{ fontSize: 30, color: 'rgba(255,255,255,0.82)', marginTop: 28, maxWidth: 1120, lineHeight: 1.45, fontWeight: 400 }}>
              {activeScene.description}
            </div>
          )}
        </AbsoluteFill>
      )}

      {/* === GANCHO VERTICAL PARA REELS / SHORTS / TIKTOK === */}
      {isSocialVertical && activeScene?.hook && (
        <div
          style={{
            position: 'absolute',
            top: barHeight + 170,
            left: 56,
            right: 56,
            textAlign: 'center',
            zIndex: 4,
            opacity: contentOpacity
          }}
        >
          <span
            style={{
              display: 'inline-block',
              padding: '14px 28px',
              borderRadius: 16,
              background: '#ffffff',
              color: '#07070a',
              fontSize: 34,
              fontWeight: 900,
              letterSpacing: '-0.02em',
              boxShadow: '0 16px 40px rgba(0,0,0,0.65)'
            }}
          >
            {activeScene.hook}
          </span>
        </div>
      )}

      {/* === PALCO 2D ARTICULADO COM CÂMERA (preservado para 2D, história, vertical e cinematográfico com elenco) === */}
      {!usarPalco3D && !isEducativo && charsVisiveis.length > 0 && (
        <AbsoluteFill
          style={{
            justifyContent: 'flex-end',
            alignItems: 'center',
            paddingBottom: isVertical ? 380 : 205,
            boxSizing: 'border-box',
            transform: `translate(${cameraX}px, ${cameraY}px) scale(${zoom})`,
            transformOrigin: 'center 62%',
            opacity: contentOpacity,
            zIndex: 3
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'flex-end',
              gap: isVertical ? 28 : charsVisiveis.length > 2 ? 40 : 108,
              transform: `translateX(${deslocamentoPalco}px)`
            }}
          >
            {charsVisiveis.map((character, index) => {
              const ehOrador = Boolean(dialogueText) && String(character.id) === oradorId;
              const acaoDoPersonagem = ehOrador && baseAction === 'parado' ? 'conversar' : baseAction;
              const exprCena = activeScene?.expression || character.expression;
              const usarImagemEstatica = modoPersonagem === 'imagem_ia' && Boolean(character.image);
              const facing = charsVisiveis.length > 1 && index >= charsVisiveis.length / 2 ? -1 : 1;

              if (usarImagemEstatica) {
                const entrance = interpolate(sceneFrame, [0, 14], [48, 0], { extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
                return (
                  <div
                    key={character.id || index}
                    style={{
                      textAlign: 'center',
                      transform: `translateY(${entrance}px) scale(${ehOrador ? 1.04 : 0.96})`,
                      opacity: dialogueText && !ehOrador ? 0.8 : 1
                    }}
                  >
                    <Img
                      src={character.image}
                      style={{
                        maxHeight: charHeight,
                        maxWidth: 320,
                        objectFit: 'contain',
                        borderRadius: 16,
                        boxShadow: ehOrador ? '0 0 36px rgba(255,255,255,0.35)' : '0 18px 32px rgba(0,0,0,0.6)'
                      }}
                    />
                    <div style={{ color: '#fff', fontSize: 20, fontWeight: 700, marginTop: 8 }}>{character.name}</div>
                  </div>
                );
              }

              return (
                <div
                  key={character.id || index}
                  style={{
                    transform: `scale(${ehOrador ? 1.05 : dialogueText ? 0.96 : 1})`,
                    opacity: dialogueText && !ehOrador ? 0.9 : 1,
                    filter: ehOrador
                      ? 'drop-shadow(0 0 24px rgba(255,255,255,0.22)) drop-shadow(0 18px 28px rgba(0,0,0,0.72))'
                      : 'drop-shadow(0 14px 22px rgba(0,0,0,0.65))'
                  }}
                >
                  <Character2DRig
                    character={character}
                    frame={sceneFrame}
                    fps={fps}
                    action={acaoDoPersonagem}
                    expression={exprCena}
                    dialogue={ehOrador ? dialogueText : ''}
                    talking={ehOrador}
                    index={index}
                    facing={facing}
                    height={charHeight}
                    showLabel
                  />
                </div>
              );
            })}
          </div>
        </AbsoluteFill>
      )}

      {/* Descrição visual discreta quando não houver fala */}
      {activeScene?.description && !legendaAtiva && !isEducativo && !(isCinematografico && charsVisiveis.length === 0) && (
        <div
          style={{
            position: 'absolute',
            bottom: barHeight + 34,
            left: '10%',
            width: '80%',
            color: 'rgba(255,255,255,0.88)',
            fontSize: isVertical ? 30 : 26,
            fontWeight: 500,
            textAlign: 'center',
            textShadow: '0 3px 14px #000',
            opacity: contentOpacity,
            zIndex: 4
          }}
        >
          {activeScene.description}
        </div>
      )}

      {/* Legenda queimada grande, branca com contorno preto, palavra por palavra */}

      {(efeitoCodigoInfo || animalCena || objetoCena) && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 9 }}>
          {efeitoCodigoInfo?.id === 'arco_iris' && (
            <div style={{
              position: 'absolute', left: '10%', right: '10%', top: '12%', height: '34%',
              borderRadius: '999px 999px 0 0',
              borderTop: '14px solid rgba(239,68,68,0.65)',
              boxShadow: 'inset 0 12px 0 rgba(250,204,21,0.55), inset 0 24px 0 rgba(34,197,94,0.5), inset 0 36px 0 rgba(59,130,246,0.5)'
            }} />
          )}
          {efeitoCodigoInfo?.id === 'linhas_velocidade' && (
            <div style={{
              position: 'absolute', inset: 0,
              background: 'repeating-linear-gradient(-15deg, transparent 0px, transparent 36px, rgba(255,255,255,0.16) 36px, rgba(255,255,255,0.16) 40px)'
            }} />
          )}
          {efeitoCodigoInfo?.id === 'balao_fala' && dialogueBody && (
            <div style={{
              position: 'absolute', top: '14%', left: '50%', transform: 'translateX(-50%)',
              background: '#ffffff', color: '#111111', padding: '12px 20px', borderRadius: 22,
              fontWeight: 700, fontSize: isVertical ? 28 : 22, maxWidth: '78%', textAlign: 'center',
              boxShadow: '0 8px 24px rgba(0,0,0,0.35)', border: '3px solid #111111'
            }}>
              {dialogueBody}
            </div>
          )}
          {efeitoCodigoInfo?.id === 'onomatopeias' && (
            <div style={{
              position: 'absolute', top: '18%', right: '10%', transform: `rotate(${(-8 + Math.sin(progress * Math.PI * 4) * 4).toFixed(1)}deg)`,
              background: '#fde047', color: '#111111', padding: '8px 18px', borderRadius: 14,
              fontWeight: 900, fontSize: isVertical ? 40 : 32, border: '4px solid #111111',
              boxShadow: '4px 4px 0 #111111'
            }}>
              POW!
            </div>
          )}
          {efeitoCodigoInfo && !['arco_iris', 'linhas_velocidade', 'balao_fala', 'onomatopeias'].includes(efeitoCodigoInfo.id) && (
            <div style={{ position: 'absolute', inset: 0 }}>
              {Array.from({ length: 12 }).map((_, i) => {
                const xPct = (i * 23 + 7) % 92;
                const yPct = ((i * 19 + progress * 90) % 90);
                return (
                  <span key={`${efeitoCodigoInfo.id}-${i}`} style={{
                    position: 'absolute', left: `${xPct}%`, top: `${yPct}%`,
                    fontSize: isVertical ? 32 : 26, opacity: 0.85,
                    filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.45))'
                  }}>
                    {efeitoCodigoInfo.simbolo}
                  </span>
                );
              })}
            </div>
          )}
          {(animalCena || objetoCena) && (
            <div style={{
              position: 'absolute', bottom: isVertical ? '22%' : '18%', right: '8%',
              display: 'flex', gap: 10, alignItems: 'center'
            }}>
              {animalCena && (
                <div style={{ fontSize: isVertical ? 64 : 54, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.5))' }} title={animalCena.nome}>
                  {animalCena.emoji}
                </div>
              )}
              {objetoCena && (
                <div style={{ fontSize: isVertical ? 58 : 48, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.5))' }} title={objetoCena.nome}>
                  {objetoCena.emoji}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {legendaAtiva && (() => {
        const seg = segmentarLegendaPalavraPorPalavra(legendaAtiva, progress, { maxPorBloco: isVertical ? 4 : 6 });
        return (
          <div
            style={{
              position: 'absolute',
              bottom: isVertical ? barHeight + 130 : barHeight + 28,
              left: isVertical ? '5%' : '9%',
              width: isVertical ? '90%' : '82%',
              boxSizing: 'border-box',
              padding: isVertical ? '14px 18px' : '10px 18px',
              textAlign: 'center',
              opacity: contentOpacity,
              zIndex: 4
            }}
          >
            {speakerLabel && (
              <div style={{ marginBottom: 8 }}>
                <span
                  style={{
                    display: 'inline-block',
                    padding: '4px 14px',
                    borderRadius: 999,
                    background: '#ffffff',
                    color: '#050507',
                    fontSize: isVertical ? 20 : 16,
                    fontWeight: 900,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    textShadow: 'none',
                    boxShadow: '0 4px 14px rgba(0,0,0,0.65)'
                  }}
                >
                  {speakerLabel}
                </span>
              </div>
            )}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: isVertical ? '8px 14px' : '6px 12px',
                fontSize: isVertical ? 54 : 38,
                fontWeight: 900,
                lineHeight: 1.15,
                letterSpacing: '-0.01em',
                color: '#ffffff',
                WebkitTextStroke: isVertical ? '3px #000000' : '2px #000000',
                paintOrder: 'stroke fill',
                textShadow: '0 4px 14px rgba(0,0,0,0.92), 0 0 3px #000000'
              }}
            >
              {seg.palavras.map((palavra, idx) => (
                <span
                  key={`${idx}-${palavra}`}
                  style={{
                    display: 'inline-block',
                    color: idx === seg.indiceAtivo ? '#fde047' : '#ffffff',
                    transform: idx === seg.indiceAtivo ? 'scale(1.08)' : 'scale(1)',
                    transition: 'transform 0.08s ease'
                  }}
                >
                  {palavra}
                </span>
              ))}
            </div>
          </div>
        );
      })()}
    </AbsoluteFill>
  );
}
