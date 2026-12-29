import { avaliarScoreQualidadeFinal } from '../../modules/studio/cinemaPipeline.js';
import { gerarBlocosLegenda } from '../../modules/subtitles/subtitleEngine.js';
import { exportarLegendasVtt } from '../../modules/editor/proEditorOps.js';

export function ProductionQualityBar({ cenas = [], sceneDurations = [], personagens = [] }) {
  if (!Array.isArray(cenas) || !cenas.length) return null;

  const avaliacao = avaliarScoreQualidadeFinal({
    scenes: cenas,
    sceneDurations,
    characters: personagens
  });

  const duracaoTotal = (Array.isArray(sceneDurations) && sceneDurations.length ? sceneDurations : cenas.map(c => c?.durationInSeconds || 5))
    .reduce((acc, d) => acc + (Number(d) || 0), 0);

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
