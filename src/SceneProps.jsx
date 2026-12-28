import React from 'react';

export const PROPS_DISPONIVEIS = [
  { id: 'montanhas', label: 'Montanhas' },
  { id: 'lua', label: 'Lua' },
  { id: 'sol', label: 'Sol' },
  { id: 'predio', label: 'Prédios / cidade' },
  { id: 'casa', label: 'Casa' },
  { id: 'arvore', label: 'Árvore' },
  { id: 'porta', label: 'Porta' },
  { id: 'portal', label: 'Portal' },
  { id: 'mesa', label: 'Mesa' },
  { id: 'cadeira', label: 'Cadeira' },
  { id: 'computador', label: 'Computador' },
  { id: 'livro', label: 'Livro' },
  { id: 'lampada', label: 'Lâmpada / poste' },
  { id: 'microfone', label: 'Microfone / palco' },
  { id: 'carro', label: 'Carro' },
  { id: 'foguete', label: 'Foguete' }
];

export function detectarPropsDaCena(cena = {}) {
  if (Array.isArray(cena.props) && cena.props.length) {
    return cena.props;
  }

  const texto = `${cena.name || ''} ${cena.description || ''} ${cena.dialogue || ''}`.toLowerCase();
  const detectados = [];
  if (/floresta|árvore|arvore|jardim|parque|bosque/.test(texto)) detectados.push('arvore');
  if (/montanha|serra|horizonte|aventura|viagem/.test(texto)) detectados.push('montanhas');
  if (/noite|lua|sombra|terror|escuro/.test(texto)) detectados.push('lua');
  if (/sol|manhã|dia|amanhec/.test(texto)) detectados.push('sol');
  if (/cidade|prédio|predio|rua|metrópole|urbano/.test(texto)) detectados.push('predio');
  if (/casa|quarto|sala|lar/.test(texto)) detectados.push('casa');
  if (/portal|mágic|magic|dimensão|futuro/.test(texto)) detectados.push('portal');
  if (/porta|entrada|passagem/.test(texto)) detectados.push('porta');
  if (/mesa|escritório|reunião|jantar/.test(texto)) detectados.push('mesa');
  if (/cadeira|sentad|sofá/.test(texto)) detectados.push('cadeira');
  if (/computador|pc|notebook|tela|código|ia/.test(texto)) detectados.push('computador');
  if (/livro|estudo|biblioteca|história/.test(texto)) detectados.push('livro');
  if (/poste|luz|lâmpada|lampada|palco/.test(texto)) detectados.push('lampada');
  if (/microfone|show|podcast|entrevista|palco/.test(texto)) detectados.push('microfone');
  if (/carro|estrada|corrida|dirig/.test(texto)) detectados.push('carro');
  if (/foguete|espaço|planeta|nave/.test(texto)) detectados.push('foguete');
  return [...new Set(detectados)];
}

/**
 * Camadas de cenários e objetos animados com movimento ambiente contínuo
 * e profundidade para a composição 1920x1080 do MOTION STUDIO.
 */
export default function SceneProps({ props = [], frame = 0, fps = 30 }) {
  const t = frame / Math.max(1, fps);
  const has = id => props.includes(id);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {/* Fundo distante: Lua / Sol */}
      {has('lua') && (
        <div
          style={{
            position: 'absolute',
            top: 120,
            right: 220,
            width: 118,
            height: 118,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 35%, #ffffff 0%, #d4d4d8 65%, #71717a 100%)',
            boxShadow: '0 0 90px rgba(255,255,255,0.28)'
          }}
        />
      )}

      {has('sol') && (
        <div
          style={{
            position: 'absolute',
            top: 100,
            right: 210,
            width: 136,
            height: 136,
            borderRadius: '50%',
            background: 'radial-gradient(circle, #ffffff 0%, #f4f4f5 60%, rgba(255,255,255,0.25) 100%)',
            boxShadow: `0 0 ${110 + Math.sin(t * 2) * 18}px rgba(255,255,255,0.35)`
          }}
        />
      )}

      {/* Montanhas */}
      {has('montanhas') && (
        <svg viewBox="0 0 1920 420" style={{ position: 'absolute', bottom: 235, width: '100%', opacity: 0.42 }}>
          <path d="M 0 420 L 220 140 L 520 340 L 860 95 L 1220 320 L 1540 120 L 1920 360 L 1920 420 Z" fill="#18181b" />
          <path d="M 0 420 L 340 210 L 660 360 L 1040 180 L 1400 350 L 1760 200 L 1920 420 Z" fill="#27272a" opacity="0.65" />
        </svg>
      )}

      {/* Prédios / horizonte urbano */}
      {has('predio') && (
        <svg viewBox="0 0 1920 460" style={{ position: 'absolute', bottom: 235, width: '100%', opacity: 0.52 }}>
          {[
            [90, 180, 140], [250, 110, 170], [450, 220, 130], [1310, 140, 160], [1490, 90, 190], [1700, 190, 150]
          ].map(([x, y, w], idx) => (
            <g key={idx}>
              <rect x={x} y={y} width={w} height={460 - y} fill="#141417" stroke="#2e2e33" strokeWidth="2" />
              {[0, 1, 2, 3].map(r => (
                <rect
                  key={r}
                  x={x + 22}
                  y={y + 34 + r * 46}
                  width={w - 44}
                  height="16"
                  fill="#ffffff"
                  opacity={((idx + r + Math.floor(t * 0.5)) % 3 === 0) ? 0.35 : 0.08}
                />
              ))}
            </g>
          ))}
        </svg>
      )}

      {/* Portal animado */}
      {has('portal') && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 245,
            width: 340,
            height: 340,
            marginLeft: -170,
            borderRadius: '50%',
            border: '4px solid rgba(255,255,255,0.6)',
            boxShadow: `0 0 ${45 + Math.sin(t * 4) * 18}px rgba(255,255,255,0.35), inset 0 0 40px rgba(255,255,255,0.2)`,
            transform: `rotate(${t * 48}deg) scale(${0.96 + Math.sin(t * 2.5) * 0.04})`,
            background: 'radial-gradient(circle, rgba(255,255,255,0.16), transparent 68%)'
          }}
        />
      )}

      {/* Casa */}
      {has('casa') && (
        <svg viewBox="0 0 260 220" style={{ position: 'absolute', left: 110, bottom: 235, width: 280, opacity: 0.78 }}>
          <polygon points="130,15 10,105 250,105" fill="#27272a" stroke="#52525b" strokeWidth="3" />
          <rect x="35" y="105" width="190" height="115" fill="#18181b" stroke="#3f3f46" strokeWidth="3" />
          <rect x="108" y="145" width="46" height="75" fill="#09090b" stroke="#71717a" strokeWidth="2" />
          <rect x="54" y="130" width="38" height="34" fill="#fafafa" opacity="0.65" />
          <rect x="168" y="130" width="38" height="34" fill="#fafafa" opacity="0.65" />
        </svg>
      )}

      {/* Árvore com copa balançando */}
      {has('arvore') && (
        <svg viewBox="0 0 180 280" style={{ position: 'absolute', right: 120, bottom: 232, width: 220, opacity: 0.85 }}>
          <rect x="78" y="140" width="24" height="140" rx="6" fill="#27272a" />
          <g transform={`translate(90,140) rotate(${Math.sin(t * 1.4) * 3})`}>
            <circle cx="0" cy="-35" r="56" fill="#1f1f23" stroke="#52525b" strokeWidth="2" />
            <circle cx="-36" cy="-12" r="38" fill="#18181b" />
            <circle cx="38" cy="-10" r="36" fill="#27272a" />
          </g>
        </svg>
      )}

      {/* Porta */}
      {has('porta') && (
        <svg viewBox="0 0 140 250" style={{ position: 'absolute', left: 260, bottom: 235, width: 150, opacity: 0.85 }}>
          <rect x="10" y="10" width="120" height="240" rx="6" fill="#18181b" stroke="#71717a" strokeWidth="4" />
          <circle cx="106" cy="132" r="7" fill="#ffffff" />
        </svg>
      )}

      {/* Lâmpada / poste com halo */}
      {has('lampada') && (
        <div style={{ position: 'absolute', left: 170, bottom: 235, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#ffffff', boxShadow: `0 0 ${95 + Math.sin(t * 3) * 12}px 22px rgba(255,255,255,0.28)` }} />
          <div style={{ width: 8, height: 290, background: '#27272a' }} />
        </div>
      )}

      {/* Mesa + computador/livro */}
      {(has('mesa') || has('computador') || has('livro')) && (
        <svg viewBox="0 0 280 140" style={{ position: 'absolute', right: 240, bottom: 232, width: 280, opacity: 0.9 }}>
          <rect x="16" y="68" width="248" height="14" rx="4" fill="#3f3f46" />
          <rect x="34" y="82" width="14" height="58" fill="#18181b" />
          <rect x="232" y="82" width="14" height="58" fill="#18181b" />
          {has('computador') && (
            <g>
              <rect x="92" y="14" width="96" height="50" rx="6" fill="#09090b" stroke="#a1a1aa" strokeWidth="3" />
              <rect x="100" y="22" width="80" height="34" fill="#ffffff" opacity={0.18 + Math.sin(t * 4) * 0.08} />
              <rect x="132" y="64" width="16" height="6" fill="#71717a" />
            </g>
          )}
          {has('livro') && (
            <g>
              <rect x="36" y="54" width="46" height="14" rx="2" fill="#e4e4e7" />
              <rect x="42" y="42" width="42" height="12" rx="2" fill="#71717a" />
            </g>
          )}
        </svg>
      )}

      {/* Cadeira */}
      {has('cadeira') && (
        <svg viewBox="0 0 110 150" style={{ position: 'absolute', left: 360, bottom: 232, width: 110, opacity: 0.85 }}>
          <rect x="20" y="10" width="14" height="80" rx="4" fill="#3f3f46" />
          <rect x="20" y="76" width="72" height="14" rx="4" fill="#3f3f46" />
          <rect x="22" y="90" width="10" height="60" fill="#18181b" />
          <rect x="78" y="90" width="10" height="60" fill="#18181b" />
        </svg>
      )}

      {/* Microfone */}
      {has('microfone') && (
        <svg viewBox="0 0 80 220" style={{ position: 'absolute', right: 340, bottom: 232, width: 70, opacity: 0.9 }}>
          <line x1="40" y1="40" x2="40" y2="210" stroke="#71717a" strokeWidth="6" />
          <rect x="26" y="14" width="28" height="44" rx="14" fill="#f4f4f5" stroke="#18181b" strokeWidth="3" />
          <ellipse cx="40" cy="212" rx="26" ry="6" fill="#27272a" />
        </svg>
      )}

      {/* Carro */}
      {has('carro') && (
        <svg
          viewBox="0 0 280 120"
          style={{
            position: 'absolute',
            left: 100 + (Math.sin(t * 0.6) * 28),
            bottom: 232,
            width: 320,
            opacity: 0.9
          }}
        >
          <path d="M 30 78 L 58 34 L 185 34 L 222 72 L 260 76 L 260 98 L 22 98 L 22 78 Z" fill="#18181b" stroke="#71717a" strokeWidth="3" />
          <rect x="70" y="42" width="102" height="28" rx="6" fill="#e4e4e7" opacity="0.25" />
          <circle cx="76" cy="96" r="20" fill="#09090b" stroke="#d4d4d8" strokeWidth="4" />
          <circle cx="204" cy="96" r="20" fill="#09090b" stroke="#d4d4d8" strokeWidth="4" />
        </svg>
      )}

      {/* Foguete */}
      {has('foguete') && (
        <svg
          viewBox="0 0 120 220"
          style={{
            position: 'absolute',
            right: 260,
            bottom: 260 + Math.sin(t * 2.2) * 14,
            width: 110,
            opacity: 0.92
          }}
        >
          <path d="M 60 12 Q 92 60 90 140 L 30 140 Q 28 60 60 12 Z" fill="#f4f4f5" stroke="#18181b" strokeWidth="3" />
          <circle cx="60" cy="82" r="14" fill="#18181b" stroke="#71717a" strokeWidth="3" />
          <polygon points="30,115 8,154 30,145" fill="#71717a" />
          <polygon points="90,115 112,154 90,145" fill="#71717a" />
          <polygon points={`46,142 74,142 60,${180 + Math.sin(t * 28) * 14}`} fill="#ffffff" opacity="0.85" />
        </svg>
      )}

      {/* Linha de chão / estúdio */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 240,
          background: 'linear-gradient(to bottom, rgba(24,24,27,0.85) 0%, #050505 100%)',
          borderTop: '1px solid rgba(255,255,255,0.12)'
        }}
      />
    </div>
  );
}
