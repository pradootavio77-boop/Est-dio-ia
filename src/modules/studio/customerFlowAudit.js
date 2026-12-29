// Ciclos 271-300 — Auditoria do Fluxo Completo do Cliente (15 etapas)

export const ETAPAS_FLUXO_CLIENTE = [
  { id: 1, chave: 'autenticacao', label: 'Entrar na conta', arquivo: 'src/AuthGate.jsx', estado: 'implementado' },
  { id: 2, chave: 'projeto', label: 'Criar projeto', arquivo: 'src/App.jsx', estado: 'implementado' },
  { id: 3, chave: 'ideia_roteiro', label: 'Informar ideia ou roteiro', arquivo: 'src/features/studio/SmartStudioPanel.jsx', estado: 'implementado' },
  { id: 4, chave: 'formato_estilo', label: 'Escolher formato e estilo', arquivo: 'src/videoTemplates.js', estado: 'implementado' },
  { id: 5, chave: 'storyboard_ia', label: 'Receber roteiro e storyboard pela IA', arquivo: 'src/modules/studio/smartStudioEngine.js', estado: 'implementado' },
  { id: 6, chave: 'revisao', label: 'Revisar personagens, cenas e narração', arquivo: 'src/features/studio/StudioDirectionPanel.jsx', estado: 'implementado' },
  { id: 7, chave: 'editor', label: 'Editar produção no editor', arquivo: 'src/EditorCenas.jsx', estado: 'implementado' },
  { id: 8, chave: 'animacoes', label: 'Gerar animações e cenas', arquivo: 'src/VideoComposition.jsx', estado: 'implementado' },
  { id: 9, chave: 'audio_efeitos', label: 'Adicionar vozes, música e efeitos', arquivo: 'src/modules/audio/audioMixer.js', estado: 'parcial_externo' },
  { id: 10, chave: 'render', label: 'Renderizar vídeo', arquivo: 'src/modules/render/segmentPlanner.js', estado: 'implementado' },
  { id: 11, chave: 'previa', label: 'Assistir à prévia', arquivo: 'src/VideoPlayer.jsx', estado: 'implementado' },
  { id: 12, chave: 'correcoes', label: 'Fazer correções', arquivo: 'src/features/studio/MultitrackControlsBar.jsx', estado: 'implementado' },
  { id: 13, chave: 'exportar_mp4', label: 'Exportar MP4', arquivo: 'server/videoQualityAudit.js', estado: 'implementado' },
  { id: 14, chave: 'biblioteca', label: 'Salvar na biblioteca', arquivo: 'src/videoStorage.js', estado: 'parcial_externo' },
  { id: 15, chave: 'download', label: 'Baixar vídeo final', arquivo: 'src/libraryUtils.js', estado: 'implementado' }
];

export function avaliarFluxoCliente(etapas = ETAPAS_FLUXO_CLIENTE) {
  const total = etapas.length;
  const implementadas = etapas.filter(e => e.estado === 'implementado').length;
  const parciaisExternas = etapas.filter(e => e.estado === 'parcial_externo').length;
  const naoImplementadas = etapas.filter(e => e.estado === 'nao_implementado').length;

  return {
    total,
    implementadas,
    parciaisExternas,
    naoImplementadas,
    percentualLocalPronto: total ? Math.round((implementadas / total) * 100) : 0,
    percentualFluxoCoberto: total ? Math.round(((implementadas + parciaisExternas) / total) * 100) : 0,
    pendenciasExternas: etapas.filter(e => e.estado === 'parcial_externo').map(e => ({
      id: e.id,
      chave: e.chave,
      label: e.label
    }))
  };
}
