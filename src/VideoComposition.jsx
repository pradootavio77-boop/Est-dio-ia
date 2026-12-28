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

function Character({ character, frame, index, sceneFrame, action, talking }) {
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

  const mouths = {
    Feliz: 'M 83 116 Q 100 133 117 116',
    Sério: 'M 85 121 L 115 121',
    Triste: 'M 83 130 Q 100 112 117 130',
    Surpreso: 'M 94 117 Q 100 139 106 117'
  };

  const skin = character.skin || '#c68658';
  const hair = hairColors[character.hair] || hairColors.Preto;
  const outfit = clothes[character.outfit] || clothes.Casual;

  const speaking = talking && Math.sin(frame * 0.8 + index) > -0.25;
  const mouth = speaking
    ? `M 85 119 Q 100 ${125 + Math.abs(Math.sin(frame * 0.8)) * 13} 115 119`
    : mouths[character.expression] || mouths.Feliz;

  const step = Math.sin(frame / 5 + index * Math.PI);
  const running = action === 'correr';
  const walking = action === 'andar';

  const bounce = running
    ? Math.abs(step) * 12
    : walking
      ? Math.abs(step) * 5
      : action === 'comemorar'
        ? Math.abs(Math.sin(frame / 5)) * 17
        : Math.sin(frame / 12 + index) * 5;

  const armLeft = action === 'apontar'
    ? -95 + Math.sin(frame / 8) * 8
    : action === 'comemorar'
      ? -145 + Math.sin(frame / 5) * 12
      : running || walking
        ? step * (running ? 38 : 24)
        : action === 'conversar' || talking
          ? Math.sin(frame / 7 + index) * 35
          : Math.sin(frame / 18 + index) * 12;

  const armRight = action === 'apontar'
    ? 10
    : action === 'comemorar'
      ? 145 - Math.sin(frame / 5) * 12
      : running || walking
        ? -step * (running ? 38 : 24)
        : action === 'conversar' || talking
          ? -Math.sin(frame / 7 + index) * 35
          : Math.sin(frame / 18 + index + 2) * 12;

  const legLeft = running
    ? step * 35
    : walking
      ? step * 22
      : action === 'comemorar'
        ? Math.sin(frame / 5) * 15
        : 0;

  const legRight = -legLeft;

  const entrance = interpolate(
    sceneFrame,
    [0, 18],
    [100, 0],
    {
      extrapolateRight: 'clamp',
      easing: Easing.out(Easing.cubic)
    }
  );

  const is3D = character.style === '3D';
  const tilt = running
    ? Math.sin(frame / 4 + index) * 6
    : walking
      ? Math.sin(frame / 6 + index) * 3
      : action === 'apontar'
        ? -4
        : action === 'reagir'
          ? Math.sin(frame / 5 + index) * 4
          : speaking
            ? Math.sin(frame / 6 + index) * 2.5
            : Math.sin(frame / 20 + index) * 1.2;

  const scaleTalk = speaking ? 1.03 + Math.abs(Math.sin(frame * 0.45)) * 0.025 : 1;

  if (character.image) {
    return (
      <div style={{
        textAlign: 'center',
        color: 'white',
        width: 340,
        flexShrink: 0,
        transform: `translateY(${bounce + entrance}px) rotate(${tilt}deg) scale(${scaleTalk})`,
        transformOrigin: 'bottom center'
      }}>
        <div style={{
          position: 'relative',
          height: 410,
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center'
        }}>
          <div style={{
            position: 'absolute',
            bottom: 8,
            width: 190,
            height: 22,
            borderRadius: '50%',
            background: 'rgba(0,0,0,0.42)',
            filter: 'blur(6px)'
          }} />
          <Img
            src={character.image}
            style={{
              maxWidth: '100%',
              maxHeight: 400,
              objectFit: 'contain',
              borderRadius: 18,
              boxShadow: speaking
                ? `0 0 28px ${character.accentColor || '#7547ff'}`
                : '0 14px 30px rgba(0,0,0,0.45)',
              position: 'relative',
              zIndex: 1
            }}
          />
        </div>

        <h2 style={{
          fontSize: 30,
          margin: '10px 0 0',
          textShadow: '0 3px 8px #000'
        }}>
          {character.name}
        </h2>

        <p style={{ opacity: .85, fontSize: 17, margin: '4px 0 0' }}>
          {character.style} • {character.outfit}
        </p>
      </div>
    );
  }

  return (
    <div style={{
      textAlign: 'center',
      color: 'white',
      transform: `translateY(${bounce + entrance}px)`,
      width: 280,
      flexShrink: 0
    }}>
      <svg viewBox="0 0 200 300" width="100%" height="340">
        <defs>
          <linearGradient id={`skin-${index}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor={skin} />
            <stop offset="100%" stopColor="#80513b" />
          </linearGradient>
          <linearGradient id={`clothes-${index}`} x1="0" x2="1">
            <stop offset="0%" stopColor={outfit} />
            <stop offset="100%" stopColor="#17213b" />
          </linearGradient>
        </defs>

        <ellipse cx="100" cy="275" rx="65" ry="10" fill="#000" opacity=".3" />

        <g transform={`rotate(${legLeft} 85 220)`}>
          <path d="M 85 215 L 78 267" stroke="#26334b" strokeWidth="19" strokeLinecap="round" />
          <path d="M 78 267 L 62 271" stroke="#f2f2f2" strokeWidth="13" strokeLinecap="round" />
        </g>

        <g transform={`rotate(${legRight} 115 220)`}>
          <path d="M 115 215 L 122 267" stroke="#26334b" strokeWidth="19" strokeLinecap="round" />
          <path d="M 122 267 L 138 271" stroke="#f2f2f2" strokeWidth="13" strokeLinecap="round" />
        </g>

        <path d="M 25 255 Q 30 174 100 168 Q 170 174 175 255 Z"
          fill={is3D ? `url(#clothes-${index})` : outfit} />

        <g transform={`rotate(${armLeft} 42 184)`}>
          <path d="M 42 184 Q 20 207 25 238" stroke={skin} strokeWidth="18" strokeLinecap="round" fill="none" />
          <circle cx="25" cy="238" r="9" fill={skin} />
        </g>

        <g transform={`rotate(${armRight} 158 184)`}>
          <path d="M 158 184 Q 180 207 175 238" stroke={skin} strokeWidth="18" strokeLinecap="round" fill="none" />
          <circle cx="175" cy="238" r="9" fill={skin} />
        </g>

        <rect x="85" y="148" width="30" height="35" rx="12" fill={skin} />
        <ellipse cx="54" cy="100" rx="12" ry="19" fill={skin} />
        <ellipse cx="146" cy="100" rx="12" ry="19" fill={skin} />
        <ellipse cx="100" cy="100" rx="48" ry="64"
          fill={is3D ? `url(#skin-${index})` : skin} />

        <path
          d="M 52 91 Q 42 25 100 30 Q 158 25 148 91 Q 137 63 121 66 Q 94 45 74 70 Q 60 73 52 91 Z"
          fill={hair}
        />

        <ellipse cx="82" cy="99" rx="5" ry="7" fill="#171717" />
        <ellipse cx="118" cy="99" rx="5" ry="7" fill="#171717" />
        <circle cx="84" cy="97" r="1.7" fill="white" />
        <circle cx="120" cy="97" r="1.7" fill="white" />
        <path d="M 72 87 Q 82 80 91 87" stroke="#39251e" strokeWidth="3" fill="none" />
        <path d="M 109 87 Q 119 80 128 87" stroke="#39251e" strokeWidth="3" fill="none" />
        <path d="M 100 101 L 95 113 Q 100 117 105 113" stroke="#875c48" strokeWidth="2" fill="none" />

        <path d={mouth} stroke="#762f38" strokeWidth="3"
          strokeLinecap="round" fill={speaking ? '#762f38' : 'none'} />

        {is3D && (
          <ellipse cx="78" cy="75" rx="12" ry="5" fill="white" opacity=".18" />
        )}
      </svg>

      <h2 style={{
        fontSize: 30,
        margin: 0,
        textShadow: '0 3px 8px #000'
      }}>
        {character.name}
      </h2>

      <p style={{ opacity: .8, fontSize: 17 }}>
        {character.style} • {character.outfit}
      </p>
    </div>
  );
}

export default function VideoComposition({
  title = 'Meu vídeo',
  background = '#101a35',
  characters = [],
  scenes = [],
  audioClips = [],
  sceneDurations = []
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const durations = scenes.map((_, index) =>
    Math.max(1, Math.round(
      (Number(sceneDurations[index]) || 5) * fps
    ))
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

  const sceneText = [
    activeScene?.name,
    activeScene?.description,
    activeScene?.dialogue
  ].join(' ').toLowerCase();

  const talking = Boolean(activeScene?.dialogue);

  const action = activeScene?.action ||
    (/correndo|correr|fugindo/.test(sceneText)
      ? 'correr'
      : /andando|caminhando/.test(sceneText)
        ? 'andar'
        : talking
          ? 'conversar'
          : 'parado');  const transicao = activeScene?.transicao || 'fade';
  const cameraTipo = activeScene?.camera || 'zoom_in';

  const fadeIn = transicao === 'corte'
    ? 1
    : interpolate(
        sceneFrame,
        [0, 12],
        [0, 1],
        { extrapolateRight: 'clamp' }
      );

  const fadeOut = transicao === 'corte'
    ? 1
    : interpolate(
        sceneFrame,
        [Math.max(0, framesPerScene - 12), framesPerScene],
        [1, 0],
        { extrapolateLeft: 'clamp' }
      );

  const sceneOpacity = Math.min(fadeIn, fadeOut);

  const zoomBase = cameraTipo === 'zoom_out'
    ? interpolate(sceneFrame, [0, framesPerScene], [1.22, 0.92], {
        extrapolateRight: 'clamp',
        easing: Easing.inOut(Easing.cubic)
      })
    : cameraTipo === 'estatico'
      ? 1
      : interpolate(sceneFrame, [0, framesPerScene], [0.92, 1.2], {
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic)
        });

  const zoomTransicao = transicao === 'zoom'
    ? interpolate(sceneFrame, [0, 12], [0.85, 1], { extrapolateRight: 'clamp' })
    : 1;

  const zoom = zoomBase * zoomTransicao;

  const cameraX = cameraTipo === 'pan_esquerda'
    ? interpolate(sceneFrame, [0, framesPerScene], [45, -45], { extrapolateRight: 'clamp' })
    : cameraTipo === 'pan_direita'
      ? interpolate(sceneFrame, [0, framesPerScene], [-45, 45], { extrapolateRight: 'clamp' })
      : cameraTipo === 'estatico'
        ? 0
        : Math.sin(sceneFrame / 55) * 12;

  const cameraY = cameraTipo === 'estatico' ? 0 : Math.cos(sceneFrame / 65) * 6;

  return (
    <AbsoluteFill style={{
      background: activeScene?.background || background,
      overflow: 'hidden'
    }}>
      {audioClips.map((clip, index) => (
        <Sequence
          key={index}
          from={clip.fromFrame}
          durationInFrames={clip.durationInFrames}
        >
          <Audio src={clip.src} volume={clip.volume ?? 1} />
        </Sequence>
      ))}

      <AbsoluteFill style={{
        background: `
          radial-gradient(circle at 50% 40%, rgba(255,255,255,.12), transparent 50%),
          linear-gradient(135deg, ${activeScene?.background || background}, #080d1c)
        `
      }} />

      {/* Imagem escolhida para esta cena */}
      {activeScene?.imageData && (
        <AbsoluteFill>
          <Img
            src={activeScene.imageData}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover'
            }}
          />
          <AbsoluteFill style={{
            background: 'rgba(0,0,0,.22)'
          }} />
        </AbsoluteFill>
      )}

      <AbsoluteFill style={{
        opacity: .15,
        backgroundImage: 'radial-gradient(white 1px, transparent 1px)',
        backgroundSize: '65px 65px'
      }} />

      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'linear-gradient(to bottom, rgba(0,0,0,.45), transparent 35%, transparent 70%, rgba(0,0,0,.6))'
      }} />

      <div style={{
        position: 'absolute',
        top: 0,
        height: 55,
        width: '100%',
        background: '#000',
        zIndex: 5
      }} />

      <div style={{
        position: 'absolute',
        bottom: 0,
        height: 55,
        width: '100%',
        background: '#000',
        zIndex: 5
      }} />

      <div style={{
        position: 'absolute',
        top: 75,
        width: '100%',
        textAlign: 'center',
        color: 'white',
        fontSize: 58,
        fontWeight: 900,
        textShadow: '0 5px 15px #000',
        zIndex: 3,
        opacity: sceneOpacity
      }}>
        {activeScene?.name || title}
      </div>

      <AbsoluteFill style={{
        justifyContent: 'center',
        alignItems: 'center',
        paddingTop: 100,
        paddingBottom: 190,
        boxSizing: 'border-box',
        transform: `translate(${cameraX}px, ${cameraY}px) scale(${zoom})`,
        transformOrigin: 'center center',
        opacity: sceneOpacity
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 35
        }}>
          {characters.map((character, index) => (
            <Character
              key={character.id || index}
              character={character}
              frame={frame}
              index={index}
              sceneFrame={sceneFrame}
              action={action}
              talking={talking}
            />
          ))}
        </div>
      </AbsoluteFill>

      {activeScene?.description && (
        <div style={{
          position: 'absolute',
          bottom: 195,
          left: '8%',
          width: '84%',
          color: 'white',
          fontSize: 27,
          fontWeight: 600,
          textAlign: 'center',
          textShadow: '0 3px 10px #000',
          opacity: sceneOpacity,
          zIndex: 3
        }}>
          {activeScene.description}
        </div>
      )}

      {activeScene?.dialogue && (
        <div style={{
          position: 'absolute',
          bottom: 75,
          left: '8%',
          width: '84%',
          boxSizing: 'border-box',
          padding: '20px 28px',
          borderRadius: 22,
          background: 'rgba(5, 10, 25, .92)',
          border: '2px solid rgba(255,255,255,.5)',
          color: 'white',
          fontSize: 29,
          fontWeight: 'bold',
          textAlign: 'center',
          opacity: sceneOpacity,
          zIndex: 4
        }}>
          💬 {activeScene.dialogue}
        </div>
      )}

      <AbsoluteFill style={{
        background: '#000',
        opacity: 1 - sceneOpacity,
        pointerEvents: 'none',
        zIndex: 6
      }} />
    </AbsoluteFill>
  );
}
