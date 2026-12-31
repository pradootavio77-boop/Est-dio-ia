import { useRef, useState } from 'react';
import { avaliarScoreQualidadeFinal } from '../../modules/studio/cinemaPipeline.js';
import { PERFIS_EXPORTACAO, FPS_SUPORTADOS, resolverPerfilExportacao } from '../../modules/render/exportPresets.js';
import { gerarBlocosLegenda } from '../../modules/subtitles/subtitleEngine.js';
import { exportarLegendasVtt } from '../../modules/editor/proEditorOps.js';
import {
  baixarBlobNoNavegador,
  detectarSuporteExportNavegador,
  exportarCanvasWebM,
  exportarCapaPNG,
  localizarCanvasExportavel
} from '../../modules/render/browserExport.js';

export function ProductionQualityBar({ cenas = [], sceneDurations = [], personagens = [] }) {
  const [perfilId, setPerfilId] = useState('fullhd_1080p');
  const [fpsExport, setFpsExport] = useState(30);
  const [exportandoLocal, setExportandoLocal] = useState(false);
  const [progressoLocal, setProgressoLocal] = useState(0);
  const [statusLocal, setStatusLocal] = useState('');
  const abortRef = useRef(null);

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
    baixarBlobNoNavegador(blob, 'legendas-motion-studio.vtt');
  }

  async function exportarNoNavegador() {
    const suporte = detectarSuporteExportNavegador();
    if (!suporte.suportaWebM) {
      setStatusLocal(suporte.motivoIndisponivel || 'Exportação local indisponível neste navegador.');
      return;
    }
    const canvas = localizarCanvasExportavel();
    if (!canvas) {
      setStatusLocal('Abra a prévia visual da cena (canvas) antes de exportar no navegador.');
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setExportandoLocal(true);
    setProgressoLocal(0);
    setStatusLocal('Gravando prévia no navegador (sem cota de servidor)...');

    try {
      const resultado = await exportarCanvasWebM(canvas, {
        fps: fpsExport,
        duracaoSegundos: Math.max(1, duracaoTotal),
        titulo: cenas[0]?.titulo || 'motion-studio-video',
        signal: controller.signal,
        onProgress: setProgressoLocal
      });
      baixarBlobNoNavegador(resultado.blob, resultado.nomeArquivo);
      const mb = (resultado.bytes / (1024 * 1024)).toFixed(2);
      setStatusLocal(`WebM exportado grátis (${mb} MB) — sem uso de cota.`);
    } catch (erro) {
      setStatusLocal(erro?.message || 'Não foi possível exportar no navegador.');
    } finally {
      abortRef.current = null;
      setExportandoLocal(false);
    }
  }

  function cancelarExportacaoLocal() {
    abortRef.current?.abort();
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
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        {!exportandoLocal ? (
          <button
            type="button"
            className="ms-btn ms-btn-secondary"
            style={{ minHeight: 38, padding: '6px 12px' }}
            onClick={exportarNoNavegador}
            title="Exporta direto no navegador sem usar fila ou cota do servidor"
          >
            Exportar grátis (WebM)
          </button>
        ) : (
          <button
            type="button"
            className="ms-btn ms-btn-secondary"
            style={{ minHeight: 38, padding: '6px 12px' }}
            onClick={cancelarExportacaoLocal}
          >
            Cancelar ({progressoLocal}%)
          </button>
        )}
        <button
          type="button"
          className="ms-btn ms-btn-secondary"
          style={{ minHeight: 38, padding: '6px 12px' }}
          onClick={baixarVtt}
        >
          Baixar WebVTT
        </button>
        <button
          type="button"
          className="ms-btn ms-btn-secondary"
          style={{ minHeight: 38, padding: '6px 12px' }}
          onClick={() => {
            try {
              const canvas = localizarCanvasExportavel();
              exportarCapaPNG(canvas, { nomeArquivo: 'motion-studio-capa.png' });
              setStatusLocal('Capa PNG baixada!');
            } catch (err) {
              setStatusLocal(err?.message || 'Não foi possível gerar a capa.');
            }
          }}
        >
          Baixar capa (PNG)
        </button>
      </div>
      {statusLocal && (
        <div style={{ width: '100%', fontSize: 11, color: '#cbd5e1' }}>
          {statusLocal}
        </div>
      )}
    </div>
  );
}
