// Contratos explícitos para recursos dependentes de serviços ou dispositivos externos.
// Mantém transparência absoluta: nenhum recurso externo é simulado como ativo.

export const CONTRATOS_RECURSOS_EXTERNOS = [
  {
    id: 'video_ia_externo',
    departamento: 9,
    nome: 'Geração de Vídeo por IA Externa',
    disponivel: false,
    motivo: 'Requer API externa ou GPU dedicada (não contratada; bloqueada no modo gratuito).'
  },
  {
    id: 'motion_capture',
    departamento: 17,
    nome: 'Motion Capture (BVH / Webcam)',
    disponivel: false,
    motivo: 'Aguarda importador BVH/MediaPipe e validação em dispositivo com câmera.'
  },
  {
    id: 'traducao_multilingue',
    departamento: 23,
    nome: 'Tradução e Dublagem Multilíngue Automática',
    disponivel: false,
    motivo: 'Depende de serviço TTS externo estável (EdgeTTS retorna 502 nesta VM).'
  },
  {
    id: 'colaboracao_tempo_real',
    departamento: 24,
    nome: 'Colaboração Multi-Usuário com Permissões',
    disponivel: false,
    motivo: 'Depende de tabelas/policies RLS de colaboração no Supabase de staging.'
  },
  {
    id: 'marketplace_assets',
    departamento: 25,
    nome: 'Marketplace de Assets e Licenciamento',
    disponivel: false,
    motivo: 'Preparado para fase SaaS futura; cobrança e vendas desativadas.'
  }
];

export function listarStatusRecursosExternos() {
  return CONTRATOS_RECURSOS_EXTERNOS.map(item => ({ ...item }));
}
