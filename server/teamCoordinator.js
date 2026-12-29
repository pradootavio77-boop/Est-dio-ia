// Equipe 10 — Inteligência Artificial e Coordenador das 12 Equipes
// Registro central de responsabilidades e detecção automática de conflitos de arquivo.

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

export function detectarConflitosArquivos(equipes = EQUIPES_OPERACAO) {
  const donoPorArquivo = new Map();
  const conflitos = [];
  for (const eq of equipes) {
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
