import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
  Img
} from 'remotion';
import { Audio } from '@remotion/media';
import Character2DRig from './Character2DRig.jsx';
import SceneProps, { detectarPropsDaCena } from './SceneProps.jsx';
import { identificarOrador } from './characterSchema.js';

function AudioClipTrack({ clip }) {
  const frame = useCurrentFrame();
  const total = Math.max(1, clip.durationInFrames || 1);
  const baseVol = Number.isFinite(Number(clip.volume)) ? Number(clip.volume) : 1;
  const fadeIn = Math.max(0, Math.min(Number(clip.fadeInFrames) || 0, total));
  const fadeOut = Math.max(0, Math.min(Number(clip.fadeOutFrames) || 0, total));

  let mult = 1;
  if (fadeIn > 0 && frame < fadeIn) {
    mult = frame / fadeIn;
  }
  if (fadeOut > 0 && frame > total - fadeOut) {
    mult = Math.min(mult, Math.max(0, (total - frame) / fadeOut));
  }

  return <Audio src={clip.src} volume={Math.max(0, baseVol * mult)} />;
}

/**
 * Composição cinematográfica Full HD 1080p (1920x1080 / 30fps) do MOTION STUDIO:
 * - Rig 2D articulado real (Character2DRig) com caminhada/corrida em deslocamento real
 * - Lip-sync seletivo: apenas o personagem orador fala enquanto outros ouvem/reagem
 * - Cenários e objetos animados (SceneProps)
 * - Câmera cinematográfica (zoom_in, zoom_out, pan_esquerda, pan_direita, tracking, drama_push, estatico)
 * - Transições (fade, corte, zoom) e fade-in/fade-out de áudio (voz, música e SFX)
 * - Suporte opcional a legendas queimadas (showSubtitles)
 */
export default function VideoComposition({
  title = 'MOTION STUDIO',
  background = '#0a0a0a',
  characters = [],
  scenes = [],
  audioClips = [],
  sceneDurations = [],
  showSubtitles = true,
  subtitles = []
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const durations = scenes.map((scene, index) =>
    Math.max(1, Math.round((Number(sceneDurations[index] ?? scene?.durationInSeconds) || 5) * fps))
  );

  let accumulatedFrames = 0;
  let sceneIndex = 0;
  let sceneStartFrame = 0;

  for (let i = 0; i < durations.length; i++) {
    if (frame < accumulatedFrames + durations[i]) {
      sceneIndex = i;
      sceneStartFrame = accumulatedFrames;
      break;
    }
    accumulatedFrames += durations[i];
    sceneIndex = Math.min(i + 1, scenes.length - 1);
    sceneStartFrame = accumulatedFrames;
  }

  if (scenes.length === 0) {
    sceneIndex = 0;
    sceneStartFrame = 0;
  }

  const activeScene = scenes[sceneIndex] || null;
  const framesPerScene = durations[sceneIndex] || fps * 5;
  const sceneFrame = Math.max(0, frame - sceneStartFrame);
  const progress = Math.min(1, sceneFrame / Math.max(1, framesPerScene));

  // Filtra apenas os personagens atribuídos a esta cena (ou todos se não houver filtro)
  const sceneChars = Array.isArray(activeScene?.characterIds) && activeScene.characterIds.length
    ? characters.filter(c => activeScene.characterIds.includes(c.id))
    : characters;
  const charsVisiveis = sceneChars.length ? sceneChars : characters;

  // Orador real desta cena: evita todos os personagens movendo a boca ao mesmo tempo
  const oradorId = identificarOrador(activeScene, charsVisiveis);
  const dialogueText = String(activeScene?.dialogue || '');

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
  const cameraTipo = activeScene?.camera || 'zoom_in';
  const modoPersonagem = activeScene?.characterRenderMode || 'rig_2d';

  const fadeIn = transicao === 'corte'
    ? 1
    : interpolate(sceneFrame, [0, 12], [0, 1], { extrapolateRight: 'clamp' });

  const fadeOut = transicao === 'corte'
    ? 1
    : interpolate(sceneFrame, [Math.max(0, framesPerScene - 12), framesPerScene], [1, 0], { extrapolateLeft: 'clamp' });

  const sceneOpacity = Math.min(fadeIn, fadeOut);

  const zoomBase = cameraTipo === 'zoom_out'
    ? interpolate(sceneFrame, [0, framesPerScene], [1.18, 0.96], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) })
    : cameraTipo === 'drama_push'
      ? interpolate(sceneFrame, [0, framesPerScene], [1.0, 1.32], { extrapolateRight: 'clamp', easing: Easing.in(Easing.cubic) })
      : cameraTipo === 'estatico'
        ? 1
        : interpolate(sceneFrame, [0, framesPerScene], [0.96, 1.12], { extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) });

  const zoomTransicao = transicao === 'zoom'
    ? interpolate(sceneFrame, [0, 14], [0.82, 1], { extrapolateRight: 'clamp' })
    : 1;

  const zoom = zoomBase * zoomTransicao;

  const cameraX = cameraTipo === 'pan_esquerda'
    ? interpolate(sceneFrame, [0, framesPerScene], [55, -55], { extrapolateRight: 'clamp' })
    : cameraTipo === 'pan_direita'
      ? interpolate(sceneFrame, [0, framesPerScene], [-55, 55], { extrapolateRight: 'clamp' })
      : cameraTipo === 'tracking'
        ? interpolate(sceneFrame, [0, framesPerScene], [-75, 75], { extrapolateRight: 'clamp' })
        : cameraTipo === 'estatico'
          ? 0
          : Math.sin(sceneFrame / 58) * 10;

  const cameraY = cameraTipo === 'estatico' ? 0 : Math.cos(sceneFrame / 68) * 5;

  // Deslocamento real horizontal durante caminhada/corrida
  const deslocamentoPalco = baseAction === 'correr'
    ? interpolate(progress, [0, 1], [-190, 190])
    : baseAction === 'andar'
      ? interpolate(progress, [0, 1], [-120, 120])
      : 0;

  const propsCena = detectarPropsDaCena(activeScene || {});
  const tempoAtualSeg = frame / Math.max(1, fps);
  const legendaExterna = Array.isArray(subtitles)
    ? subtitles.find(b => tempoAtualSeg >= b.inicio && tempoAtualSeg <= b.fim)?.texto
    : '';
  const legendaAtiva = showSubtitles
    ? (legendaExterna || activeScene?.legendaCustom || activeScene?.dialogue || '')
    : '';

  const sceneBg = activeScene?.background || background || '#0a0a0a';

  return (
    <AbsoluteFill style={{ background: sceneBg, overflow: 'hidden' }}>
      {/* Faixas de áudio com fade-in/fade-out (voz + música Sonic + SFX) */}
      {audioClips.map((clip, index) => (
        <Sequence key={index} from={clip.fromFrame} durationInFrames={clip.durationInFrames}>
          <AudioClipTrack clip={clip} />
        </Sequence>
      ))}

      {/* Iluminação de estúdio cinematográfico */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 50% 34%, rgba(255,255,255,0.16), transparent 55%), linear-gradient(180deg, ${sceneBg} 0%, #050505 100%)`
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
          opacity: 0.08,
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)',
          backgroundSize: '72px 72px'
        }}
      />

      {/* Cenários e objetos animados com parallax */}
      <SceneProps props={propsCena} frame={sceneFrame} fps={fps} />

      {/* Vinheta cinematográfica */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at center, transparent 48%, rgba(0,0,0,0.68) 100%)',
          pointerEvents: 'none'
        }}
      />

      {/* Barras widescreen cinematográficas */}
      <div style={{ position: 'absolute', top: 0, height: 48, width: '100%', background: '#000', zIndex: 5 }} />
      <div style={{ position: 'absolute', bottom: 0, height: 48, width: '100%', background: '#000', zIndex: 5 }} />

      {/* Cabeçalho discreto da cena */}
      <div
        style={{
          position: 'absolute',
          top: 66,
          left: 64,
          right: 64,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          color: '#fff',
          zIndex: 4,
          opacity: sceneOpacity
        }}
      >
        <div>
          <div style={{ fontSize: 16, letterSpacing: '0.2em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.58)' }}>
            {title} • Cena {sceneIndex + 1}/{Math.max(1, scenes.length)}
          </div>
          <div style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-0.02em', textShadow: '0 4px 18px rgba(0,0,0,0.8)' }}>
            {activeScene?.name || title}
          </div>
        </div>
        <div style={{ fontSize: 15, letterSpacing: '0.16em', color: 'rgba(255,255,255,0.55)', fontFamily: 'monospace' }}>
          1080P • {fps}FPS
        </div>
      </div>

      {/* Palco de personagens articulados com câmera */}
      <AbsoluteFill
        style={{
          justifyContent: 'flex-end',
          alignItems: 'center',
          paddingBottom: 205,
          boxSizing: 'border-box',
          transform: `translate(${cameraX}px, ${cameraY}px) scale(${zoom})`,
          transformOrigin: 'center 62%',
          opacity: sceneOpacity,
          zIndex: 3
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-end',
            gap: charsVisiveis.length > 2 ? 40 : 95,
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
                    opacity: dialogueText && !ehOrador ? 0.78 : 1
                  }}
                >
                  <Img
                    src={character.image}
                    style={{
                      maxHeight: 420,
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
                  opacity: dialogueText && !ehOrador ? 0.88 : 1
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
                  height={440}
                  showLabel
                />
              </div>
            );
          })}
        </div>
      </AbsoluteFill>

      {/* Descrição visual discreta quando não houver fala */}
      {activeScene?.description && !legendaAtiva && (
        <div
          style={{
            position: 'absolute',
            bottom: 78,
            left: '10%',
            width: '80%',
            color: 'rgba(255,255,255,0.88)',
            fontSize: 26,
            fontWeight: 500,
            textAlign: 'center',
            textShadow: '0 3px 14px #000',
            opacity: sceneOpacity,
            zIndex: 4
          }}
        >
          {activeScene.description}
        </div>
      )}

      {/* Legenda queimada sincronizada */}
      {legendaAtiva && (
        <div
          style={{
            position: 'absolute',
            bottom: 70,
            left: '10%',
            width: '80%',
            boxSizing: 'border-box',
            padding: '16px 28px',
            borderRadius: 12,
            background: 'rgba(0,0,0,0.82)',
            border: '1px solid rgba(255,255,255,0.22)',
            color: '#ffffff',
            fontSize: 30,
            fontWeight: 700,
            lineHeight: 1.32,
            textAlign: 'center',
            whiteSpace: 'pre-line',
            textShadow: '0 2px 8px rgba(0,0,0,0.9)',
            opacity: sceneOpacity,
            zIndex: 4
          }}
        >
          {legendaAtiva}
        </div>
      )}

      {/* Transição para preto */}
      <AbsoluteFill
        style={{
          background: '#000',
          opacity: 1 - sceneOpacity,
          pointerEvents: 'none',
          zIndex: 6
        }}
      />
    </AbsoluteFill>
  );
}
