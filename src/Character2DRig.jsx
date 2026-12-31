import React from 'react';
import {
  normalizarPersonagem,
  resolverCorCabelo,
  resolverCorRoupa,
  calcularVisemaFala
} from './characterSchema.js';
import {
  calcularOlharEContatoVisual,
  calcularSquashStretch
} from './modules/animation/actingEngine.js';

function escurecerHex(hex, fator = 0.72) {
  const m = String(hex || '').replace('#', '');
  if (m.length !== 6) return '#1a1a1a';
  const r = Math.max(0, Math.min(255, Math.round(parseInt(m.slice(0, 2), 16) * fator)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(m.slice(2, 4), 16) * fator)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(m.slice(4, 6), 16) * fator)));
  return `rgb(${r},${g},${b})`;
}

/**
 * Rig 2D articulado hierárquico do MOTION STUDIO:
 * - Tronco -> pescoço -> cabeça (com piscada, sobrancelhas emocionais e lip-sync por visema)
 * - Ombros -> braço superior -> cotovelo -> antebraço -> mão (esq/dir)
 * - Quadris -> coxa -> joelho -> canela -> sapato (esq/dir)
 * - 7 estilos de cabelo, 4 formatos de rosto, 4 estilos de olho, 9 acessórios
 * - 9 animações reais (parado, andar, correr, acenar, conversar, apontar, comemorar, sentar, reagir)
 * Determinístico por frame/fps: funciona igualmente no navegador e no render Remotion 1080p!
 */
export default function Character2DRig({
  character,
  frame = 0,
  fps = 30,
  action = 'parado',
  expression = '',
  dialogue = '',
  talking = false,
  index = 0,
  facing = 1,
  height = 380,
  showLabel = false
}) {
  const p = normalizarPersonagem(character);
  const t = frame / Math.max(1, fps);
  const phase = t * Math.PI * 2;
  const offset = index * 1.15;

  const skin = p.skin;
  const skinShadow = escurecerHex(skin, 0.78);
  const hair = resolverCorCabelo(p);
  const outfit = resolverCorRoupa(p);
  const outfitShadow = escurecerHex(outfit, 0.72);
  const pants = p.pantsColor;
  const shoe = p.shoeColor;
  const accent = p.accentColor;
  const eyeColor = p.eyes;
  const expr = expression || p.expression || 'Feliz';
  const has = id => p.accessoriesList.includes(id);

  // Proporções reais por porte físico
  const scaleW = p.bodyType === 'Forte' ? 1.16 : p.bodyType === 'Esbelto' ? 0.88 : p.bodyType === 'Infantil' ? 0.92 : 1;
  const scaleH = p.bodyType === 'Infantil' ? 0.82 : 1;
  const headScale = p.bodyType === 'Infantil' ? 1.18 : 1;

  // === CINEMÁTICA DE ANIMAÇÃO (angulações hierárquicas em graus) ===
  let bodyY = Math.sin(phase * 0.5 + offset) * 2.5;
  let torsoRot = Math.sin(phase * 0.4 + offset) * 1.2;
  let headRot = Math.sin(phase * 0.35 + offset) * 2.2;
  let headY = 0;

  let lShoulder = 8 + Math.sin(phase * 0.5 + offset) * 3;
  let lElbow = -10;
  let rShoulder = -8 - Math.sin(phase * 0.5 + offset) * 3;
  let rElbow = 10;

  let lHip = 0;
  let lKnee = 0;
  let rHip = 0;
  let rKnee = 0;
  let capeSway = Math.sin(phase * 0.7 + offset) * 6;

  if (action === 'andar') {
    const cyc = Math.sin(phase * 1.45 + offset);
    const liftL = Math.max(0, Math.sin(phase * 1.45 + offset + Math.PI / 2));
    const liftR = Math.max(0, -Math.sin(phase * 1.45 + offset + Math.PI / 2));
    bodyY = -Math.abs(cyc) * 6;
    torsoRot = 3 + cyc * 2.5;
    headRot = -2 + Math.sin(phase * 1.45 + offset) * 3;
    lHip = cyc * 26;
    lKnee = -liftL * 32;
    rHip = -cyc * 26;
    rKnee = -liftR * 32;
    lShoulder = -cyc * 28;
    lElbow = -16 - Math.max(0, -cyc) * 16;
    rShoulder = cyc * 28;
    rElbow = -16 - Math.max(0, cyc) * 16;
    capeSway = 14 + Math.sin(phase * 2.8) * 6;
  } else if (action === 'correr') {
    const cyc = Math.sin(phase * 2.8 + offset);
    const liftL = Math.max(0, Math.sin(phase * 2.8 + offset + Math.PI / 2));
    const liftR = Math.max(0, -Math.sin(phase * 2.8 + offset + Math.PI / 2));
    bodyY = -Math.abs(cyc) * 14;
    torsoRot = 14 + cyc * 4;
    headRot = -8 + cyc * 4;
    lHip = cyc * 44;
    lKnee = -liftL * 58;
    rHip = -cyc * 44;
    rKnee = -liftR * 58;
    lShoulder = -cyc * 48;
    lElbow = -68;
    rShoulder = cyc * 48;
    rElbow = -68;
    capeSway = 28 + Math.sin(phase * 5.5) * 9;
  } else if (action === 'acenar') {
    bodyY = Math.sin(phase * 0.7) * 2;
    headRot = -4 + Math.sin(phase * 0.9) * 3;
    rShoulder = -128 + Math.sin(phase * 2.4) * 12;
    rElbow = -38 + Math.sin(phase * 2.4 + 0.5) * 26;
    lShoulder = 12;
    lElbow = -12;
  } else if (action === 'conversar' || talking) {
    const g1 = Math.sin(phase * 1.5 + offset);
    const g2 = Math.cos(phase * 1.2 + offset);
    bodyY = Math.sin(phase * 0.9) * 2.5;
    torsoRot = g1 * 2.2;
    headRot = g2 * 5;
    headY = Math.abs(g1) * -2;
    lShoulder = 24 + g1 * 22;
    lElbow = -52 + g2 * 20;
    rShoulder = -28 - g2 * 24;
    rElbow = -58 + g1 * 20;
  } else if (action === 'apontar') {
    torsoRot = -5;
    headRot = 4;
    rShoulder = -88 + Math.sin(phase * 0.8) * 3;
    rElbow = -6;
    lShoulder = 18;
    lElbow = -20;
  } else if (action === 'comemorar') {
    const hop = Math.abs(Math.sin(phase * 2.1 + offset));
    bodyY = -hop * 22;
    torsoRot = Math.sin(phase * 2.1) * 4;
    headRot = Math.sin(phase * 2.1) * 5;
    lShoulder = 148 + Math.sin(phase * 3.0) * 12;
    lElbow = -18;
    rShoulder = -148 - Math.sin(phase * 3.0) * 12;
    rElbow = 18;
    lHip = hop * 12;
    rHip = -hop * 8;
    lKnee = -hop * 18;
    rKnee = -hop * 18;
    capeSway = 18 + hop * 14;
  } else if (action === 'sentar') {
    bodyY = 44;
    torsoRot = -2;
    lHip = -84;
    lKnee = 84;
    rHip = -80;
    rKnee = 80;
    lShoulder = 16;
    lElbow = -56;
    rShoulder = -16;
    rElbow = 56;
  } else if (action === 'reagir') {
    const jolt = Math.sin(phase * 3.2) * 0.5 + 0.5;
    bodyY = -jolt * 9;
    torsoRot = -9;
    headRot = -8 + Math.sin(phase * 4) * 3;
    lShoulder = 78 + jolt * 25;
    lElbow = -65;
    rShoulder = -78 - jolt * 25;
    rElbow = 65;
  }

  // === EXPRESSÕES, PISCADAS E SINCRONIZAÇÃO LABIAL ===
  const blinkCycle = (frame + index * 29) % Math.max(45, Math.round(fps * 3.2));
  const blinking = blinkCycle < 3;

  const visema = calcularVisemaFala(dialogue, frame, fps, talking);

  const browOffsetY =
    expr === 'Surpreso' || expr === 'Assustado' ? -4.5 : expr === 'Bravo' ? 2 : expr === 'Triste' ? -1 : 0;
  const browTilt =
    expr === 'Bravo' ? 6 : expr === 'Triste' || expr === 'Assustado' ? -6 : expr === 'Sério' ? 2 : 0;

  const renderMouth = () => {
    if (talking && visema !== 'fechada') {
      if (visema === 'aberta') {
        return <ellipse cx="0" cy="18" rx="8.5" ry="7.2" fill="#3a171c" stroke="#1b0a0c" strokeWidth="1.5" />;
      }
      if (visema === 'redonda') {
        return <ellipse cx="0" cy="18" rx="5.2" ry="6.2" fill="#3a171c" stroke="#1b0a0c" strokeWidth="1.5" />;
      }
      if (visema === 'sorriso') {
        return <path d="M -9 16 Q 0 24 9 16 Z" fill="#3a171c" stroke="#1b0a0c" strokeWidth="1.5" />;
      }
      return <ellipse cx="0" cy="18" rx="7" ry="3.8" fill="#3a171c" stroke="#1b0a0c" strokeWidth="1.5" />;
    }

    if (expr === 'Surpreso') {
      // Boca fechada/curvada quando NÃO está falando (evita parecer lip-sync ativo)
      return <path d="M -6.5 19 Q 0 14.5 6.5 19" stroke="#3a171c" strokeWidth="2.8" strokeLinecap="round" fill="none" />;
    }
    if (expr === 'Assustado') {
      // Linha tensa fechada quando NÃO está falando
      return <path d="M -8 20 Q -4 17 0 20 Q 4 23 8 20" stroke="#3a171c" strokeWidth="2.6" strokeLinecap="round" fill="none" />;
    }
    if (expr === 'Triste') {
      return <path d="M -10 22 Q 0 13 10 22" stroke="#3a171c" strokeWidth="2.8" strokeLinecap="round" fill="none" />;
    }
    if (expr === 'Bravo') {
      return <path d="M -9 20 Q 0 15 9 20" stroke="#3a171c" strokeWidth="2.8" strokeLinecap="round" fill="none" />;
    }
    if (expr === 'Sério') {
      return <path d="M -9 18 L 9 18" stroke="#3a171c" strokeWidth="2.8" strokeLinecap="round" fill="none" />;
    }
    return <path d="M -10 15 Q 0 25 10 15" stroke="#3a171c" strokeWidth="2.8" strokeLinecap="round" fill="none" />;
  };

  const renderFaceShape = () => {
    if (p.faceShape === 'redondo') {
      return <circle cx="0" cy="0" r="34" fill={`url(#skin-${uid})`} />;
    }
    if (p.faceShape === 'quadrado') {
      return <rect x="-31" y="-34" width="62" height="67" rx="16" fill={`url(#skin-${uid})`} />;
    }
    if (p.faceShape === 'coracao') {
      return (
        <path
          d="M 0 34 C -24 28 -33 6 -32 -12 C -31 -29 -17 -37 0 -37 C 17 -37 31 -29 32 -12 C 33 6 24 28 0 34 Z"
          fill={`url(#skin-${uid})`}
        />
      );
    }
    return <ellipse cx="0" cy="0" rx="31" ry="35" fill={`url(#skin-${uid})`} />;
  };

  const renderHairBack = () => {
    if (p.hairStyle === 'longo') {
      return (
        <path
          d="M -35 -12 Q -42 32 -34 62 Q 0 70 34 62 Q 42 32 35 -12 Z"
          fill={hair}
        />
      );
    }
    if (p.hairStyle === 'rabo_cavalo') {
      return (
        <g transform={`rotate(${Math.sin(phase * 1.1) * 5} 22 -14)`}>
          <path d="M 22 -18 Q 52 -4 44 40 Q 34 38 28 16 Q 26 -4 18 -14 Z" fill={hair} />
          <circle cx="23" cy="-14" r="5" fill={accent} />
        </g>
      );
    }
    return null;
  };

  const renderHairFront = () => {
    if (p.hairStyle === 'careca') return null;
    if (p.hairStyle === 'cacheado') {
      return (
        <g fill={hair}>
          <circle cx="-24" cy="-22" r="14" />
          <circle cx="-9" cy="-32" r="15" />
          <circle cx="10" cy="-32" r="15" />
          <circle cx="25" cy="-21" r="13" />
          <circle cx="-30" cy="-7" r="10" />
          <circle cx="30" cy="-7" r="10" />
        </g>
      );
    }
    if (p.hairStyle === 'moicano') {
      return (
        <path
          d="M -18 -26 Q -8 -58 6 -56 Q 20 -54 22 -24 Q 10 -30 -18 -26 Z"
          fill={hair}
        />
      );
    }
    if (p.hairStyle === 'franja') {
      return (
        <path
          d="M -34 -6 Q -34 -42 0 -41 Q 34 -42 34 -6 Q 16 -24 2 -14 Q -16 -2 -34 -6 Z"
          fill={hair}
        />
      );
    }
    if (p.hairStyle === 'longo') {
      return (
        <path
          d="M -35 -6 Q -34 -43 0 -42 Q 34 -43 35 -6 Q 20 -26 0 -22 Q -20 -26 -35 -6 Z"
          fill={hair}
        />
      );
    }
    // curto e rabo_cavalo
    return (
      <path
        d="M -33 -6 Q -33 -42 0 -41 Q 33 -42 33 -6 Q 20 -24 0 -22 Q -20 -24 -33 -6 Z"
        fill={hair}
      />
    );
  };

  // Etapa 2: olhar/contato visual com micro-sacadas e squash/stretch preservando volume
  const olhar = calcularOlharEContatoVisual({
    origem: { x: 0, y: 0 },
    alvo: { x: facing * 2.5, y: talking ? 0.15 : 0 },
    frame,
    fps
  });
  const velVerticalAprox = action === 'correr' ? Math.cos(phase * 2.2) * 3.8 : action === 'comemorar' ? Math.cos(phase * 1.8) * 4.2 : 0;
  const squash = calcularSquashStretch(velVerticalAprox, 0.2);

  const renderEye = side => {
    const cx = side * 12;
    const ry = p.eyeStyle === 'grande' ? 7.5 : p.eyeStyle === 'determinado' ? 4.8 : 6;
    const rx = p.eyeStyle === 'grande' ? 6 : 5;
    if (blinking) {
      return (
        <path
          d={`M ${cx - rx} -2 Q ${cx} 2 ${cx + rx} -2`}
          stroke="#141414"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    const irisDx = olhar.gazeX * 1.15;
    const irisDy = olhar.gazeY * 0.8;
    return (
      <g>
        <ellipse cx={cx} cy="-2" rx={rx} ry={ry} fill="#fafafa" />
        <ellipse cx={cx + irisDx} cy={-1.5 + irisDy} rx={rx * 0.62} ry={ry * 0.72} fill={eyeColor} />
        <circle cx={cx + irisDx + 1.3} cy={-3.6 + irisDy} r="1.4" fill="#ffffff" />
      </g>
    );
  };

  const is3DStyle = p.style === '3D';
  const uid = `${String(p.id || 'rig').replace(/[^a-zA-Z0-9]/g, '')}-${index}`;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        flexShrink: 0
      }}
    >
      <svg
        viewBox="-95 -40 190 315"
        style={{ height, width: 'auto', overflow: 'visible', filter: 'drop-shadow(0 18px 26px rgba(0,0,0,0.45))' }}
        aria-label={`Personagem 2D articulado ${p.name}`}
      >
        <defs>
          <linearGradient id={`skin-${uid}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor={skin} />
            <stop offset="100%" stopColor={skinShadow} />
          </linearGradient>
          <linearGradient id={`cloth-${uid}`} x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor={outfit} />
            <stop offset="100%" stopColor={outfitShadow} />
          </linearGradient>
        </defs>

        {/* Sombra de contato no chão */}
        <ellipse
          cx="0"
          cy="255"
          rx={48 * scaleW}
          ry={9}
          fill="#000"
          opacity={Math.max(0.18, 0.42 + bodyY * 0.008)}
        />

        <g transform={`scale(${facing}, 1) translate(0, ${bodyY}) scale(${(scaleW * squash.scaleX).toFixed(4)}, ${(scaleH * squash.scaleY).toFixed(4)})`}>
          {/* Capa (atrás do corpo, com física de balanço) */}
          {has('capa') && (
            <g transform={`translate(0, 74) rotate(${capeSway})`}>
              <path
                d="M -28 0 Q -48 92 -56 142 L 56 142 Q 48 92 28 0 Z"
                fill={accent}
                opacity="0.92"
              />
            </g>
          )}

          {/* Mochila (atrás do tronco) */}
          {has('mochila') && (
            <rect
              x="-38"
              y="76"
              width="76"
              height="68"
              rx="14"
              fill={escurecerHex(accent, 0.65)}
              stroke="#111"
              strokeWidth="2"
            />
          )}

          {/* === PERNA ESQUERDA (quadril -> coxa -> joelho -> canela -> sapato) === */}
          <g transform={`translate(-15, 148) rotate(${lHip})`}>
            <rect x="-10" y="-4" width="20" height="54" rx="10" fill={pants} />
            <g transform={`translate(0, 46) rotate(${lKnee})`}>
              <rect x="-9" y="-3" width="18" height="54" rx="9" fill={escurecerHex(pants, 0.9)} />
              <path d="M -10 47 L 16 47 Q 22 47 22 55 L -12 55 Z" fill={shoe} />
            </g>
          </g>

          {/* === PERNA DIREITA === */}
          <g transform={`translate(15, 148) rotate(${rHip})`}>
            <rect x="-10" y="-4" width="20" height="54" rx="10" fill={pants} />
            <g transform={`translate(0, 46) rotate(${rKnee})`}>
              <rect x="-9" y="-3" width="18" height="54" rx="9" fill={escurecerHex(pants, 0.9)} />
              <path d="M -10 47 L 16 47 Q 22 47 22 55 L -12 55 Z" fill={shoe} />
            </g>
          </g>

          {/* === TRONCO ARTICULADO === */}
          <g transform={`translate(0, 148) rotate(${torsoRot})`}>
            {/* Braço esquerdo (ombro -> cotovelo -> antebraço -> mão) */}
            <g transform={`translate(-31, -68) rotate(${lShoulder})`}>
              <rect x="-8" y="-5" width="16" height="42" rx="8" fill={outfit} />
              <g transform={`translate(0, 34) rotate(${lElbow})`}>
                <rect x="-7" y="-4" width="14" height="38" rx="7" fill={skin} />
                <circle cx="0" cy="36" r="8" fill={skin} />
              </g>
            </g>

            {/* Tronco */}
            <path
              d="M -30 -76 Q 0 -86 30 -76 L 26 2 Q 0 12 -26 2 Z"
              fill={is3DStyle ? `url(#cloth-${uid})` : outfit}
            />
            {/* Detalhe de gola / faixa */}
            <path
              d="M -14 -79 L 0 -60 L 14 -79"
              stroke={accent}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <rect x="-26" y="-8" width="52" height="7" rx="3" fill={accent} opacity="0.88" />

            {/* Cachecol */}
            {has('cachecol') && (
              <g>
                <rect x="-21" y="-84" width="42" height="14" rx="7" fill={accent} />
                <path
                  d={`M 6 -72 Q ${18 + capeSway * 0.4} -50 ${16 + capeSway * 0.7} -32`}
                  stroke={accent}
                  strokeWidth="10"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            )}

            {/* === PESCOÇO & CABEÇA === */}
            <g transform={`translate(0, -82) translate(0, ${headY}) rotate(${headRot}) scale(${headScale})`}>
              <rect x="-10" y="-12" width="20" height="18" rx="7" fill={skinShadow} />

              <g transform="translate(0, -40)">
                {renderHairBack()}
                {/* Orelhas */}
                <ellipse cx="-31" cy="2" rx="6" ry="9" fill={skinShadow} />
                <ellipse cx="31" cy="2" rx="6" ry="9" fill={skinShadow} />

                {/* Rosto */}
                {renderFaceShape()}

                {/* Olhos */}
                {renderEye(-1)}
                {renderEye(1)}

                {/* Sobrancelhas emocionais */}
                <path
                  d={`M -20 ${-13 + browOffsetY} L -5 ${-13 + browOffsetY + browTilt * 0.45}`}
                  stroke="#171717"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <path
                  d={`M 5 ${-13 + browOffsetY + browTilt * 0.45} L 20 ${-13 + browOffsetY}`}
                  stroke="#171717"
                  strokeWidth="3"
                  strokeLinecap="round"
                />

                {/* Nariz */}
                <path d="M 0 0 L -2.5 8 Q 0 10 3 8" stroke={skinShadow} strokeWidth="2.2" fill="none" strokeLinecap="round" />

                {/* Máscara facial opcional */}
                {has('mascara') && (
                  <path
                    d="M -29 6 Q 0 12 29 6 L 26 24 Q 0 34 -26 24 Z"
                    fill="#141414"
                    stroke="#3f3f46"
                    strokeWidth="1.5"
                  />
                )}

                {/* Boca / lip-sync */}
                {!has('mascara') && renderMouth()}

                {/* Cabelo frontal */}
                {renderHairFront()}

                {/* Óculos */}
                {has('oculos') && (
                  <g fill="none" stroke="#111111" strokeWidth="3">
                    <circle cx="-12" cy="-2" r="9.5" fill="rgba(255,255,255,0.12)" />
                    <circle cx="12" cy="-2" r="9.5" fill="rgba(255,255,255,0.12)" />
                    <line x1="-2.5" y1="-2" x2="2.5" y2="-2" />
                    <line x1="-21.5" y1="-2" x2="-31" y2="-4" />
                    <line x1="21.5" y1="-2" x2="31" y2="-4" />
                  </g>
                )}

                {/* Headset / Fone */}
                {has('fone') && (
                  <g>
                    <path d="M -33 -4 Q -33 -44 0 -44 Q 33 -44 33 -4" fill="none" stroke="#111111" strokeWidth="5" />
                    <rect x="-39" y="-10" width="11" height="22" rx="5" fill="#111111" stroke={accent} strokeWidth="2" />
                    <rect x="28" y="-10" width="11" height="22" rx="5" fill="#111111" stroke={accent} strokeWidth="2" />
                  </g>
                )}

                {/* Chapéu */}
                {has('chapeu') && (
                  <g transform="translate(0, -30)">
                    <ellipse cx="0" cy="2" rx="44" ry="8" fill="#18181b" />
                    <path d="M -25 2 L -21 -24 Q 0 -30 21 -24 L 25 2 Z" fill="#18181b" />
                    <rect x="-23" y="-6" width="46" height="5" fill={accent} />
                  </g>
                )}

                {/* Boné */}
                {has('bone') && (
                  <g transform="translate(0, -24)">
                    <path d="M -32 0 Q -30 -26 0 -26 Q 30 -26 32 0 Z" fill="#18181b" />
                    <path d="M 8 -2 L 48 4 Q 36 8 8 4 Z" fill={accent} />
                  </g>
                )}

                {/* Coroa */}
                {has('coroa') && (
                  <path
                    d="M -22 -29 L -25 -52 L -10 -40 L 0 -58 L 10 -40 L 25 -52 L 22 -29 Z"
                    fill="#f4f4f5"
                    stroke="#18181b"
                    strokeWidth="2"
                  />
                )}
              </g>
            </g>

            {/* Braço direito (frente) */}
            <g transform={`translate(31, -68) rotate(${rShoulder})`}>
              <rect x="-8" y="-5" width="16" height="42" rx="8" fill={outfit} />
              <g transform={`translate(0, 34) rotate(${rElbow})`}>
                <rect x="-7" y="-4" width="14" height="38" rx="7" fill={skin} />
                <circle cx="0" cy="36" r="8" fill={skin} />
              </g>
            </g>
          </g>
        </g>
      </svg>

      {showLabel && (
        <div style={{ textAlign: 'center', marginTop: 6 }}>
          <div style={{ fontWeight: 700, fontSize: 18, color: '#fff', textShadow: '0 2px 8px #000' }}>
            {p.name}
          </div>
          <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
            {p.style} • {p.outfit}
          </div>
        </div>
      )}
    </div>
  );
}
