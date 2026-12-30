import { useState } from 'react';
import { MOVIMENTOS_CAMERA, PRESETS_LENTE } from '../../modules/direction/cinematography.js';
import { BIBLIOTECA_MUNDOS } from '../../modules/worlds/worldLibrary.js';
import { TRANSICOES_DISPONIVEIS } from '../../modules/vfx/transitions.js';
import { PRESETS_COR } from '../../modules/vfx/postProcessing.js';
import { construirRegistroContinuidade } from '../../modules/direction/aiActingDirector.js';
import { avaliarQualidadeAnimacaoCena } from '../../modules/quality/animationSceneEvaluator.js';

export function StudioDirectionPanel({ cenas = [], personagens = [], onApplyPreset, onNotify }) {
  const [movimento, setMovimento] = useState('zoom_in');
  const [lente, setLente] = useState('normal');
  const [mundoId, setMundoId] = useState(BIBLIOTECA_MUNDOS[0]?.id || '');
  const [transicao, setTransicao] = useState('dissolve');
  const [corPreset, setCorPreset] = useState('cinema_quente');

  function aplicarNasCenas() {
    if (!cenas.length) return;
    const mundo = BIBLIOTECA_MUNDOS.find(m => m.id === mundoId) || null;
    const atualizadas = cenas.map(cena => ({
      ...cena,
      cameraMovimento: movimento,
      lenteVirtual: lente,
      mundoPresetId: mundo ? mundo.id : cena.mundoPresetId,
      transicaoSaida: transicao,
      corPreset
    }));
    onApplyPreset?.(atualizadas);
    onNotify?.(`Direção aplicada em ${atualizadas.length} cena(s): ${movimento}, lente ${lente}, cor ${corPreset}.`);
  }

  function dirigirAtuacaoEContinuidade() {
    if (!cenas.length) return;
    const reg = construirRegistroContinuidade(cenas, personagens);
    const atualizadas = cenas.map((cena, i) => {
      const dir = reg.cenas[i] || {};
      return {
        ...cena,
        oradorId: dir.oradorId ?? cena.oradorId,
        ouvinteId: dir.ouvinteId ?? cena.ouvinteId,
        gestoOrador: dir.gestoOrador ?? cena.gestoOrador,
        expression: dir.emocao || cena.expression,
        periodoDia: dir.continuidadeSaida?.periodoDia || cena.periodoDia || 'dia'
      };
    });
    const alertasTotais = atualizadas.reduce(
      (acc, cena) => acc + avaliarQualidadeAnimacaoCena(cena).alertas.length,
      0
    );
    onApplyPreset?.(atualizadas);
    onNotify?.(`Atuação e continuidade aplicadas em ${atualizadas.length} cena(s) (${alertasTotais} alerta(s) de revisão).`);
  }

  return (
    <details style={{ marginTop: 14, padding: 12, borderRadius: 10, background: '#0d0d0d', border: '1px solid #262626' }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
        🎥 Cinematografia, Mundos 3D e Pós-Produção (VFX)
      </summary>
      <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
        <label style={{ fontSize: 12, display: 'grid', gap: 4 }}>
          Movimento de câmera
          <select className="ms-input" value={movimento} onChange={e => setMovimento(e.target.value)}>
            {Object.values(MOVIMENTOS_CAMERA).map(m => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </label>
        <label style={{ fontSize: 12, display: 'grid', gap: 4 }}>
          Lente virtual
          <select className="ms-input" value={lente} onChange={e => setLente(e.target.value)}>
            {Object.values(PRESETS_LENTE).map(l => (
              <option key={l.id} value={l.id}>{l.mm}mm ({l.abertura})</option>
            ))}
          </select>
        </label>
        <label style={{ fontSize: 12, display: 'grid', gap: 4 }}>
          Cenário / Mundo 3D
          <select className="ms-input" value={mundoId} onChange={e => setMundoId(e.target.value)}>
            {BIBLIOTECA_MUNDOS.map(w => (
              <option key={w.id} value={w.id}>{w.nome} ({w.categoria})</option>
            ))}
          </select>
        </label>
        <label style={{ fontSize: 12, display: 'grid', gap: 4 }}>
          Transição entre cenas
          <select className="ms-input" value={transicao} onChange={e => setTransicao(e.target.value)}>
            {TRANSICOES_DISPONIVEIS.map(t => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
        </label>
        <label style={{ fontSize: 12, display: 'grid', gap: 4 }}>
          Gradação de cor / LUT
          <select className="ms-input" value={corPreset} onChange={e => setCorPreset(e.target.value)}>
            {Object.entries(PRESETS_COR).map(([id, cfg]) => (
              <option key={id} value={id}>{cfg.nome}</option>
            ))}
          </select>
        </label>
      </div>
      <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          className="ms-btn ms-btn-secondary"
          disabled={!cenas.length}
          onClick={aplicarNasCenas}
          style={{ minHeight: 40 }}
        >
          Aplicar direção e VFX nas cenas ({cenas.length})
        </button>
        <button
          type="button"
          className="ms-btn ms-btn-secondary"
          disabled={!cenas.length}
          onClick={dirigirAtuacaoEContinuidade}
          style={{ minHeight: 40 }}
        >
          Dirigir atuação e continuidade
        </button>
      </div>
    </details>
  );
}
