import { useMemo, useState } from 'react';
import {
  criarEstadoMultipista,
  alternarMudoFaixa,
  serializarSnapshotEditor
} from '../../modules/editor/multitrackState.js';
import {
  aplicarDuracaoEmLote,
  aplicarTransicoesEntreCenas
} from '../../modules/editor/proEditorOps.js';
import { TRANSICOES_DISPONIVEIS } from '../../modules/vfx/transitions.js';

export function MultitrackControlsBar({
  cenas = [],
  sceneDurations = [],
  onChange,
  onDurationsChange
}) {
  const [duracaoLote, setDuracaoLote] = useState(5);
  const [transicaoTipo, setTransicaoTipo] = useState('dissolve');
  const [transicaoDuracao, setTransicaoDuracao] = useState(0.5);
  const [aviso, setAviso] = useState('');

  const estadoMultipista = useMemo(
    () => criarEstadoMultipista({ scenes: cenas, sceneDurations }),
    [cenas, sceneDurations]
  );

  function alternarMudoCena(clipId) {
    const atualizado = alternarMudoFaixa(estadoMultipista, 'video', clipId);
    const mapaMudo = new Map(atualizado.faixas.video.map(c => [c.sceneIndex, Boolean(c.mudo)]));
    onChange?.(cenas.map((cena, i) => ({ ...cena, mudo: mapaMudo.get(i) ?? Boolean(cena.mudo) })));
    setAviso('Estado de áudio da faixa atualizado.');
  }

  function aplicarDuracaoTodas() {
    if (!cenas.length) return;
    const novas = aplicarDuracaoEmLote(sceneDurations.length ? sceneDurations : cenas.map(() => duracaoLote), duracaoLote);
    onDurationsChange?.(novas);
    setAviso(`Duração de ${Number(duracaoLote)}s aplicada em ${novas.length} cena(s).`);
  }

  function aplicarTransicoesTodas() {
    if (!cenas.length) return;
    const atualizadas = aplicarTransicoesEntreCenas(cenas, transicaoTipo, transicaoDuracao);
    onChange?.(atualizadas);
    setAviso(`Transição "${transicaoTipo}" (${transicaoDuracao}s) aplicada em ${atualizadas.length} cena(s).`);
  }

  function copiarSnapshot() {
    try {
      const json = serializarSnapshotEditor(estadoMultipista);
      navigator.clipboard?.writeText(json).catch(() => {});
      setAviso(`Snapshot multipista gerado (${json.length} bytes).`);
    } catch (err) {
      setAviso(`Não foi possível gerar snapshot: ${err.message}`);
    }
  }

  if (!cenas.length) return null;

  return (
    <details style={{ marginBottom: 14, padding: 12, borderRadius: 10, background: '#0d0d0d', border: '1px solid #262626' }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
        Controles Multipista e Lote ({estadoMultipista.faixas.video.length} cena(s) · {estadoMultipista.duracaoTotalSegundos}s)
      </summary>

      <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
        <label style={{ fontSize: 12, color: '#bbb' }}>
          Duração em lote (s)
          <input
            type="number"
            min={1}
            max={60}
            value={duracaoLote}
            onChange={e => setDuracaoLote(Math.max(1, Math.min(60, Number(e.target.value) || 5)))}
            className="ms-input"
            style={{ marginTop: 4 }}
          />
        </label>

        <label style={{ fontSize: 12, color: '#bbb' }}>
          Transição entre cenas
          <select
            value={transicaoTipo}
            onChange={e => setTransicaoTipo(e.target.value)}
            className="ms-input"
            style={{ marginTop: 4 }}
          >
            {(TRANSICOES_DISPONIVEIS || []).map(t => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
        </label>

        <label style={{ fontSize: 12, color: '#bbb' }}>
          Duração da transição (s)
          <input
            type="number"
            min={0.1}
            max={3}
            step={0.1}
            value={transicaoDuracao}
            onChange={e => setTransicaoDuracao(Math.max(0.1, Math.min(3, Number(e.target.value) || 0.5)))}
            className="ms-input"
            style={{ marginTop: 4 }}
          />
        </label>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <button type="button" className="ms-btn ms-btn-secondary" onClick={aplicarDuracaoTodas}>
          Aplicar duração em todas
        </button>
        <button type="button" className="ms-btn ms-btn-secondary" onClick={aplicarTransicoesTodas}>
          Aplicar transição em todas
        </button>
        <button type="button" className="ms-btn ms-btn-secondary" onClick={copiarSnapshot}>
          Copiar snapshot JSON
        </button>
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
        {estadoMultipista.faixas.video.map(clip => (
          <button
            key={clip.id}
            type="button"
            className="ms-btn ms-btn-secondary"
            style={{ fontSize: 11, padding: '4px 8px', opacity: clip.mudo ? 0.55 : 1 }}
            onClick={() => alternarMudoCena(clip.id)}
            title="Alternar mudo da cena"
          >
            {clip.mudo ? '🔇' : '🔊'} {clip.titulo} ({clip.duracao}s)
          </button>
        ))}
      </div>

      {aviso && <p className="ms-help" style={{ marginTop: 8 }}>{aviso}</p>}
    </details>
  );
}
