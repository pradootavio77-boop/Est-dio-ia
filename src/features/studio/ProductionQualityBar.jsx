import { useState } from 'react';
import { avaliarScoreQualidadeFinal } from '../../modules/studio/cinemaPipeline.js';
import { PERFIS_EXPORTACAO, FPS_SUPORTADOS, resolverPerfilExportacao } from '../../modules/render/exportPresets.js';
import { gerarBlocosLegenda } from '../../modules/subtitles/subtitleEngine.js';
import { exportarLegendasVtt } from '../../modules/editor/proEditorOps.js';

export function ProductionQualityBar({ cenas = [], sceneDurations = [], personagens = [] }) {
  const [perfilId, setPerfilId] = useState('fullhd_1080p');
  const [fpsExport, setFpsExport] = useState(30);
  if (!Array.isArray(cenas) || !cenas.length) return null;

  const avaliacao = avaliarScoreQualidadeFinal({
    scenes: cenas,
    sceneDurations,
    characters: personagens
  });

  const duracaoTotal = (Array.isArray(sceneDurations) && sceneDurations.length ? sceneDurations : cenas.map(c => c?.durationInSeconds || 5))
    .reduce((acc, d) => acc + (Number(d) || 0), 0);

  const perfilExport = resolverPerfilExportacao({ perfilId, fps: fpsExport, duracaoSeg: Math.max(1, duracaoTotal) });

  function baixarVtt() {
    const blocos = gerarBlocosLegenda({ scenes: cenas, sceneDurations });
    const conteudo = exportarLegendasVtt(blocos);
    const blob = new Blob([conteudo], { type: 'text/vtt;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'legendas-motion-studio.vtt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div
      className="ms-alert"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        marginBottom: 12,
        padding: '10px 12px',
        borderRadius: 10,
        background: '#0d0d0d',
        border: '1px solid #262626',
        fontSize: 12
      }}
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <span>
          <strong>Qualidade:</strong> {avaliacao.score}/100 ({avaliacao.classificacao})
        </span>
        <span>
          <strong>Duração:</strong> {Math.round(duracaoTotal)}s
        </span>
        <span>
          <strong>Alertas:</strong> {avaliacao.alertasContinuidade}
        </span>
        <select
          aria-label="Perfil de exportação"
          className="ms-input"
          style={{ width: 'auto', minHeight: 34, padding: '2px 8px', fontSize: 12 }}
          value={perfilId}
          onChange={e => setPerfilId(e.target.value)}
        >
          {Object.values(PERFIS_EXPORTACAO).map(p => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>
        <select
          aria-label="FPS de exportação"
          className="ms-input"
          style={{ width: 'auto', minHeight: 34, padding: '2px 8px', fontSize: 12 }}
          value={fpsExport}
          onChange={e => setFpsExport(Number(e.target.value) || 30)}
        >
          {FPS_SUPORTADOS.map(f => (
            <option key={f} value={f}>{f} fps</option>
          ))}
        </select>
        <span>
          <strong>Est.:</strong> ~{perfilExport.tamanhoEstimadoMb} MB ({perfilExport.framesTotais} frames)
        </span>
      </div>
      <button
        type="button"
        className="ms-btn ms-btn-secondary"
        style={{ minHeight: 38, padding: '6px 12px' }}
        onClick={baixarVtt}
      >
        Baixar WebVTT
      </button>
    </div>
  );
}
