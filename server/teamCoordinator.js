// Equipe 10 / Departamento 30 — Coordenador Central do MOTION STUDIO
// Mantém compatibilidade com as 12 equipes originais (EQUIPES_OPERACAO) e expande
// a organização para os 30 departamentos especializados sem conflitos de arquivo.

export const EQUIPES_OPERACAO = [
  { id: 1, nome: 'Personagens e Modelagem', modulos: ['src/modules/characters/presets.js'], status: 'ciclo_1_ativo' },
  { id: 2, nome: 'Animação e Movimentos', modulos: ['src/modules/animation/motionEngine.js'], status: 'ciclo_1_ativo' },
  { id: 3, nome: 'Cenários e Mundos', modulos: ['src/modules/worlds/worldBuilder.js'], status: 'ciclo_1_ativo' },
  { id: 4, nome: 'Imagens e Geração Visual', modulos: ['src/modules/visuals/promptBuilder.js'], status: 'ciclo_1_ativo' },
  { id: 5, nome: 'Roteiro e Direção Cinematográfica', modulos: ['src/modules/direction/directorEngine.js'], status: 'ciclo_1_ativo' },
  { id: 6, nome: 'Vozes e Áudio', modulos: ['src/modules/audio/audioMixer.js', 'server/ttsService.js', 'server/sonicService.js'], status: 'ciclo_1_ativo' },
  { id: 7, nome: 'Editor Profissional', modulos: ['src/modules/editor/timelineEngine.js'], status: 'ciclo_1_ativo' },
  { id: 8, nome: 'Efeitos Visuais e Pós-Produção', modulos: ['src/modules/vfx/postProcessing.js'], status: 'ciclo_1_ativo' },
  { id: 9, nome: 'Renderização e Desempenho', modulos: ['src/modules/render/segmentPlanner.js', 'server/queuePolicy.js', 'render-service.js'], status: 'ciclo_1_ativo' },
  { id: 10, nome: 'Inteligência Artificial e Agentes', modulos: ['server/teamCoordinator.js', 'server/aiProviders.js'], status: 'ciclo_1_ativo' },
  { id: 11, nome: 'Biblioteca e Experiência do Cliente', modulos: ['src/modules/library/autoSave.js', 'src/libraryUtils.js'], status: 'ciclo_1_ativo' },
  { id: 12, nome: 'Infraestrutura e Segurança', modulos: ['render.staging.yaml', 'tests/staging-config.test.js', 'docs/AMBIENTE_TESTES_STAGING.md'], status: 'staging_preparado' }
];

export const DEPARTAMENTOS_OPERACAO = [
  { id: 1, nome: 'Modelagem de Personagens', equipePai: 1, prioridade: 'P1', modulos: ['src/modules/characters/presets.js'], dependencias: [], contrato: 'criarPersonagemDePreset / obterMaterialPBR', status: 'ativo', criterioAceitacao: 'Presets 2D/3D e materiais PBR consistentes' },
  { id: 2, nome: 'Rigging e Movimentação', equipePai: 2, prioridade: 'P1', modulos: ['src/modules/animation/motionEngine.js'], dependencias: [1], contrato: 'calcularPoseCorporal', status: 'ativo', criterioAceitacao: 'Pose biomecânica determinística sem NaN' },
  { id: 3, nome: 'Animação Facial', equipePai: 2, prioridade: 'P1', modulos: ['src/Character2DRig.jsx'], dependencias: [1, 2], contrato: 'Character2DRig (talking/expression)', status: 'ativo', criterioAceitacao: 'Lip-sync exclusivo do orador' },
  { id: 4, nome: 'Cenários e Mundos', equipePai: 3, prioridade: 'P2', modulos: ['src/modules/worlds/worldBuilder.js'], dependencias: [], contrato: 'construirCenarioPorDescricao', status: 'ativo', criterioAceitacao: 'Bioma, clima e iluminação detectados' },
  { id: 5, nome: 'Materiais e Iluminação', equipePai: 3, prioridade: 'P2', modulos: ['src/Scene3DStage.jsx'], dependencias: [1, 4], contrato: 'Scene3DStage (WebGL swangle)', status: 'ativo', criterioAceitacao: 'Materiais PBR e sombras estáveis em 3D' },
  { id: 6, nome: 'Direção Cinematográfica', equipePai: 5, prioridade: 'P1', modulos: ['src/modules/direction/directorEngine.js'], dependencias: [7], contrato: 'planejarDirecaoCenas', status: 'ativo', criterioAceitacao: 'Câmeras variadas sem repetição consecutiva' },
  { id: 7, nome: 'Roteiro e Storyboard', equipePai: 5, prioridade: 'P1', modulos: ['src/storyEngine.js'], dependencias: [], contrato: 'generateStory', status: 'ativo', criterioAceitacao: 'Roteiro estruturado em cenas válidas' },
  { id: 8, nome: 'Geração de Imagens', equipePai: 4, prioridade: 'P2', modulos: ['src/modules/visuals/promptBuilder.js'], dependencias: [1], contrato: 'construirPromptPersonagem / planejarUpscaleImagem', status: 'ativo', criterioAceitacao: 'Prompts determinísticos e cálculo de upscale' },
  { id: 9, nome: 'Geração de Vídeos por IA', equipePai: 10, prioridade: 'P4', modulos: ['server/aiProviders.js'], dependencias: [26], contrato: 'executarTextoComFallback', status: 'parcial_externo', criterioAceitacao: 'Fallback gratuito sem cobrança externa' },
  { id: 10, nome: 'Vozes e Dublagem', equipePai: 6, prioridade: 'P2', modulos: ['server/ttsService.js'], dependencias: [], contrato: 'gerarNarracaoComFallback', status: 'parcial_externo', criterioAceitacao: 'Failover honesto sem voz simulada' },
  { id: 11, nome: 'Música e Efeitos Sonoros', equipePai: 6, prioridade: 'P2', modulos: ['src/modules/audio/audioMixer.js', 'server/sonicService.js'], dependencias: [10], contrato: 'calcularVolumeMusicaComDucking / extrairJanelasVozDasCenas', status: 'ativo', criterioAceitacao: 'WAV válido e ducking durante falas' },
  { id: 12, nome: 'Editor Profissional', equipePai: 7, prioridade: 'P1', modulos: ['src/modules/editor/timelineEngine.js', 'src/EditorCenas.jsx'], dependencias: [6, 11], contrato: 'criarHistoricoTimeline / desfazerTimeline / refazerTimeline', status: 'ativo', criterioAceitacao: 'Undo/redo imutável e edição por cena' },
  { id: 13, nome: 'Efeitos Visuais', equipePai: 8, prioridade: 'P2', modulos: ['src/modules/vfx/postProcessing.js'], dependencias: [4], contrato: 'gerarParticulasDeterministicas', status: 'ativo', criterioAceitacao: 'Partículas determinísticas por frame' },
  { id: 14, nome: 'Pós-Produção', equipePai: 8, prioridade: 'P2', modulos: ['src/VideoComposition.jsx'], dependencias: [12, 13], contrato: 'VideoComposition (colorGrade + cross-dissolve)', status: 'ativo', criterioAceitacao: '0 quadros pretos em transições 2D/3D' },
  { id: 15, nome: 'Renderização', equipePai: 9, prioridade: 'P3', modulos: ['src/modules/render/segmentPlanner.js', 'render-service.js'], dependencias: [14], contrato: 'planejarSegmentosRender / renderMedia', status: 'ativo', criterioAceitacao: 'MP4 H.264/AAC válido com segmentação' },
  { id: 16, nome: 'Produção Virtual', equipePai: 3, prioridade: 'P4', modulos: ['src/Character3DPreview.jsx'], dependencias: [5], contrato: 'Character3DPreview', status: 'ativo', criterioAceitacao: 'Pré-visualização 3D interativa' },
  { id: 17, nome: 'Motion Capture', equipePai: 2, prioridade: 'P4', modulos: [], dependencias: [2], contrato: 'contrato_futuro_bvh_mediapipe', status: 'planejado', criterioAceitacao: 'Importação BVH/landmarks validada' },
  { id: 18, nome: 'Biblioteca de Recursos', equipePai: 11, prioridade: 'P3', modulos: ['src/libraryUtils.js'], dependencias: [], contrato: 'filtrarNuvemDuplicada / nomeArquivoDownload', status: 'ativo', criterioAceitacao: 'Sem duplicidade local/nuvem' },
  { id: 19, nome: 'Gerenciamento de Projetos', equipePai: 11, prioridade: 'P3', modulos: ['src/modules/library/autoSave.js'], dependencias: [18], contrato: 'salvarRascunhoLocal / carregarRascunhoLocal', status: 'ativo', criterioAceitacao: 'Autosave versionado isolado por usuário' },
  { id: 20, nome: 'Templates', equipePai: 11, prioridade: 'P2', modulos: ['src/modules/templates/templateCatalog.js'], dependencias: [7, 14], contrato: 'listarTemplates / aplicarTemplate', status: 'ativo', criterioAceitacao: 'Templates editáveis prontos para prévia' },
  { id: 21, nome: 'Filmes e Séries', equipePai: 5, prioridade: 'P3', modulos: ['src/modules/series/seriesPlanner.js'], dependencias: [7, 19], contrato: 'criarSerie / adicionarEpisodio / validarContinuidadeSerie', status: 'ativo', criterioAceitacao: 'Continuidade de personagens entre episódios' },
  { id: 22, nome: 'Legendas e Acessibilidade', equipePai: 6, prioridade: 'P2', modulos: ['src/modules/subtitles/subtitleEngine.js'], dependencias: [7, 10], contrato: 'gerarLegendasSRT / validarVelocidadeLeitura', status: 'ativo', criterioAceitacao: 'SRT válido e CPS acessível' },
  { id: 23, nome: 'Tradução e Localização', equipePai: 6, prioridade: 'P4', modulos: [], dependencias: [10, 22], contrato: 'contrato_traducao_multilingue', status: 'planejado', criterioAceitacao: 'Preservação de timing e orador' },
  { id: 24, nome: 'Colaboração', equipePai: 11, prioridade: 'P4', modulos: [], dependencias: [19, 27], contrato: 'contrato_compartilhamento_permissoes', status: 'planejado', criterioAceitacao: 'Permissões por papel (leitor/editor)' },
  { id: 25, nome: 'Marketplace', equipePai: 11, prioridade: 'P5', modulos: [], dependencias: [18, 27], contrato: 'contrato_catalogo_licenciamento', status: 'planejado', criterioAceitacao: 'Procedência e licença explícitas' },
  { id: 26, nome: 'APIs e Integrações', equipePai: 10, prioridade: 'P4', modulos: ['src/apiUtils.js'], dependencias: [], contrato: 'lerRespostaJson / validarTipoMidia', status: 'ativo', criterioAceitacao: 'Respostas JSON seguras sem vazar HTML' },
  { id: 27, nome: 'Segurança', equipePai: 12, prioridade: 'P0', modulos: ['server/mediaPolicy.js'], dependencias: [], contrato: 'resolverMidiasParaRender / allow-list', status: 'ativo', criterioAceitacao: 'Isolamento por usuário e bloqueio SSRF' },
  { id: 28, nome: 'Infraestrutura', equipePai: 12, prioridade: 'P3', modulos: ['server/queuePolicy.js', 'render.staging.yaml', 'tests/staging-config.test.js'], dependencias: [15, 27], contrato: 'ordenarFilaJusta / criarControladorCotaDiaria', status: 'staging_preparado', criterioAceitacao: 'Staging isolado de produção' },
  { id: 29, nome: 'Administração SaaS', equipePai: 12, prioridade: 'P5', modulos: ['server/diagnostics.js'], dependencias: [27, 28], contrato: 'coletarDiagnosticoSistema', status: 'ativo', criterioAceitacao: 'Relatório sem segredos e sem cobrança ativa' },
  { id: 30, nome: 'Qualidade e Inteligência', equipePai: 10, prioridade: 'P1', modulos: ['src/modules/quality/continuityChecker.js', 'server/teamCoordinator.js'], dependencias: [6, 14, 22], contrato: 'auditarContinuidadeProjeto / detectarConflitosArquivos', status: 'ativo', criterioAceitacao: 'Alertas acionáveis e zero conflitos' }
];

export function detectarConflitosArquivos(lista = EQUIPES_OPERACAO) {
  const donoPorArquivo = new Map();
  const conflitos = [];
  for (const eq of lista) {
    for (const arq of eq.modulos || []) {
      if (donoPorArquivo.has(arq)) {
        conflitos.push({ arquivo: arq, equipes: [donoPorArquivo.get(arq), eq.id] });
      } else {
        donoPorArquivo.set(arq, eq.id);
      }
    }
  }
  return conflitos;
}

export function resumirDepartamentos(departamentos = DEPARTAMENTOS_OPERACAO) {
  const porStatus = {};
  for (const d of departamentos) {
    porStatus[d.status] = (porStatus[d.status] || 0) + 1;
  }
  const conflitos = detectarConflitosArquivos(departamentos);
  return {
    total: departamentos.length,
    conflitos: conflitos.length,
    detalhesConflitos: conflitos,
    porStatus
  };
}
