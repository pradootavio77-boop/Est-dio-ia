// Etapa 1 (Ciclos 51–60) — Registro Canônico da Arquitetura do MOTION STUDIO
// Fonte única de verdade mapeando os domínios de produção, módulos reais e status honesto.

export const MAPA_ARQUITETURA = [
  {
    etapa: '51-60',
    dominio: 'arquitetura_e_auditoria',
    titulo: 'Auditoria e Arquitetura',
    status: 'implementado_testado',
    modulos: [
      'server/teamCoordinator.js',
      'server/diagnostics.js',
      'server/routes/studioMetaRoutes.js',
      'src/modules/studio/systemRegistry.js'
    ]
  },
  {
    etapa: '61-70',
    dominio: 'frontend_e_ux',
    titulo: 'Frontend e Experiência do Cliente',
    status: 'implementado_testado',
    modulos: [
      'src/App.jsx',
      'src/features/studio/TemplatesCatalogPanel.jsx',
      'src/features/studio/SmartStudioPanel.jsx',
      'src/features/studio/SeriesPlannerPanel.jsx',
      'src/features/studio/ProductionQualityBar.jsx',
      'src/modules/ui/responsiveLayout.js'
    ]
  },
  {
    etapa: '71-80',
    dominio: 'editor_profissional',
    titulo: 'Editor Profissional e Timeline',
    status: 'implementado_testado',
    modulos: [
      'src/EditorCenas.jsx',
      'src/modules/editor/timelineEngine.js',
      'src/modules/editor/multitrackState.js',
      'src/modules/editor/proEditorOps.js',
      'src/modules/library/autoSave.js'
    ]
  },
  {
    etapa: '81-90',
    dominio: 'personagens_e_animacao',
    titulo: 'Personagens 2D/3D e Animação',
    status: 'implementado_testado',
    modulos: [
      'src/CharacterCreator.jsx',
      'src/modules/characters/presets.js',
      'src/modules/characters/characterRigSpec.js',
      'src/modules/animation/motionEngine.js',
      'src/modules/visuals/referenceValidator.js'
    ]
  },
  {
    etapa: '91-100',
    dominio: 'cenarios_e_cinematografia',
    titulo: 'Cenários 3D e Cinematografia',
    status: 'implementado_testado',
    modulos: [
      'src/modules/worlds/worldBuilder.js',
      'src/modules/worlds/worldLibrary.js',
      'src/modules/direction/directorEngine.js',
      'src/modules/direction/cinematography.js',
      'src/modules/studio/cinemaPipeline.js'
    ]
  },
  {
    etapa: '101-110',
    dominio: 'inteligencia_artificial',
    titulo: 'IA, Roteiro e Storyboard',
    status: 'implementado_testado',
    modulos: [
      'server/aiProviders.js',
      'src/modules/studio/smartStudioEngine.js',
      'src/modules/visuals/promptBuilder.js'
    ]
  },
  {
    etapa: '111-120',
    dominio: 'audio_e_pos_producao',
    titulo: 'Áudio, Dublagem, Legendas e VFX',
    status: 'parcial_externo',
    observacao: 'Motor local pronto e testado; TTS PT-BR estável em produção depende de Piper local ou EdgeTTS em staging.',
    modulos: [
      'server/ttsService.js',
      'server/sonicService.js',
      'src/modules/audio/audioMixer.js',
      'src/modules/audio/audioTracks.js',
      'src/modules/subtitles/subtitleEngine.js',
      'src/modules/vfx/postProcessing.js',
      'src/modules/vfx/transitions.js'
    ]
  },
  {
    etapa: '121-130',
    dominio: 'motor_renderizacao',
    titulo: 'Renderização MP4, FFmpeg e Filas',
    status: 'implementado_testado',
    modulos: [
      'server/queuePolicy.js',
      'server/renderPersistence.js',
      'server/videoQualityAudit.js',
      'src/modules/render/segmentPlanner.js',
      'src/modules/render/renderJobLifecycle.js'
    ]
  },
  {
    etapa: '131-140',
    dominio: 'saas_e_infraestrutura',
    titulo: 'SaaS, Segurança, BYOK e Cotas',
    status: 'parcial_externo',
    observacao: 'Código, RLS e testes completos; falta aplicar schema e validar Supabase/BYOK em staging real.',
    modulos: [
      'server/middleware/rateLimit.js',
      'server/quotaStore.js',
      'server/services/vault.js',
      'src/modules/saas/quotaPlans.js',
      'src/modules/saas/auditLog.js',
      'src/modules/saas/platformOps.js',
      'supabase/schema.sql'
    ]
  },
  {
    etapa: '141-150',
    dominio: 'integracao_escala_homologacao',
    titulo: 'Integração, Escala e Homologação',
    status: 'implementado_testado',
    modulos: [
      'server/capacityEvaluator.js',
      'tests/cycles-51-150.test.js',
      'docs/RELATORIO_FINAL_CICLOS_51_150.md'
    ]
  }
];

export function resumirMapaArquitetura() {
  const resumo = { totalDominios: MAPA_ARQUITETURA.length, implementadoTestado: 0, parcialExterno: 0 };
  for (const item of MAPA_ARQUITETURA) {
    if (item.status === 'implementado_testado') resumo.implementadoTestado += 1;
    else resumo.parcialExterno += 1;
  }
  return resumo;
}
