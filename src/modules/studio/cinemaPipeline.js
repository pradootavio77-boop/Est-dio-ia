// Ciclos 21–30 — Pipeline de Inteligência Cinematográfica
// Compõe os módulos existentes para arco dramático, storyboard com timecode,
// iluminação por humor, consistência de elenco, composição câmera/cenário,
// spec de edição visual, diff de revisões e score automático de qualidade.

import { construirCenarioPorDescricao } from '../worlds/worldBuilder.js';
import { planejarCameraCena } from '../direction/cinematography.js';
import { auditarContinuidadeProjeto } from '../quality/continuityChecker.js';

const ILUMINACAO_POR_HUMOR = {
  tensao: { keyIntensity: 1.35, fillIntensity: 0.25, rimIntensity: 0.9, tempKelvin: 4200, nome: 'Alto Contraste Dramático' },
  alegria: { keyIntensity: 1.15, fillIntensity: 0.75, rimIntensity: 0.45, tempKelvin: 5600, nome: 'Luz Quente Vibrante' },
  misterio: { keyIntensity: 0.9, fillIntensity: 0.2, rimIntensity: 1.0, tempKelvin: 3800, nome: 'Chiaroscuro / Neblina' },
  futurista: { keyIntensity: 1.1, fillIntensity: 0.45, rimIntensity: 1.1, tempKelvin: 7200, nome: 'Neon Frio Sci-Fi' },
  nostalgia: { keyIntensity: 1.0, fillIntensity: 0.6, rimIntensity: 0.4, tempKelvin: 3400, nome: 'Hora Dourada Suave' },
  epico: { keyIntensity: 1.4, fillIntensity: 0.5, rimIntensity: 1.0, tempKelvin: 5000, nome: 'Volumétrica Cinematográfica' }
};

export function gerarArcoDramatico(ideia = '', totalCenas = 5) {
  const n = Math.max(3, Math.min(12, Math.floor(Number(totalCenas) || 5)));
  const base = String(ideia || 'História original').trim();
  const beats = [];
  for (let i = 0; i < n; i += 1) {
    const progresso = n > 1 ? i / (n - 1) : 0;
    const tensao = Number(Math.sin(progresso * Math.PI * 0.85).toFixed(2));
    const fase = i === 0 ? 'gancho' : i === n - 1 ? 'resolucao' : progresso >= 0.6 ? 'climax' : 'escalada';
    beats.push({
      cena: i + 1,
      fase,
      tensao,
      resumo: `${fase.toUpperCase()}: ${base}`
    });
  }
  return { ideia: base, totalBeats: beats.length, beats };
}

function formatarTimecode(segundos = 0) {
  const total = Math.max(0, Math.floor(Number(segundos) || 0));
  const h = String(Math.floor(total / 3600)).padStart(2, '0');
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function enriquecerStoryboardComTempo(storyboard = []) {
  let cursor = 0;
  return (Array.isArray(storyboard) ? storyboard : []).map((item, idx) => {
    const dur = Math.max(1, Number(item.duracaoSegundos) || 5);
    const tcInicio = formatarTimecode(cursor);
    const tcFim = formatarTimecode(cursor + dur);
    cursor += dur;
    return {
      ...item,
      planoNumero: idx + 1,
      timecodeInicio: tcInicio,
      timecodeFim: tcFim
    };
  });
}

export function sugerirIluminacaoPorHumor(humor = 'epico') {
  const chave = String(humor || 'epico').toLowerCase().trim();
  return ILUMINACAO_POR_HUMOR[chave] || ILUMINACAO_POR_HUMOR.epico;
}

export function validarConsistenciaElenco(scenes = [], characters = []) {
  const mapaChars = new Map((Array.isArray(characters) ? characters : []).map(c => [String(c.id), c]));
  const modosPorId = new Map();
  const inconsistencias = [];

  (Array.isArray(scenes) ? scenes : []).forEach((cena, idx) => {
    const ids = Array.isArray(cena?.characterIds) ? cena.characterIds : [];
    ids.forEach(rawId => {
      const id = String(rawId);
      const char = mapaChars.get(id);
      const modoAtual = cena?.characterRenderMode || char?.renderMode || 'rig_2d';
      if (modosPorId.has(id) && modosPorId.get(id) !== modoAtual) {
        inconsistencias.push({
          characterId: id,
          sceneIndex: idx,
          esperado: modosPorId.get(id),
          encontrado: modoAtual
        });
      } else {
        modosPorId.set(id, modoAtual);
      }
    });
  });

  return {
    consistente: inconsistencias.length === 0,
    totalPersonagensVerificados: modosPorId.size,
    inconsistencias
  };
}

export function comporAmbienteECamera(scene = {}, { aspectRatio = '16:9', humor = 'epico', movimento = 'estatica', lente = 'normal' } = {}) {
  const cenario = construirCenarioPorDescricao(`${scene.name || ''} ${scene.description || ''}`);
  const camera = planejarCameraCena({ movimento, lente, aspectRatio, plano: scene.plano || 'medio' });
  const iluminacao = sugerirIluminacaoPorHumor(humor);
  return { cenario, camera, iluminacao };
}

export function montarSpecEdicaoImagem({ operacao = 'estilo', prompt = '', aspectRatio = '16:9', provedor = 'local_opcional' } = {}) {
  const operacoesValidas = ['gerar', 'editar', 'remover_fundo', 'trocar_cenario', 'upscale', 'estilo'];
  const op = operacoesValidas.includes(operacao) ? operacao : 'estilo';
  return {
    operacao: op,
    prompt: String(prompt || '').trim(),
    aspectRatio,
    provedor,
    requerInfraExterna: provedor !== 'local_opcional',
    status: 'especificado'
  };
}

export function compararRevisoesProducao(antes = {}, depois = {}) {
  const a = Array.isArray(antes?.scenes) ? antes.scenes : [];
  const b = Array.isArray(depois?.scenes) ? depois.scenes : [];
  const maxLen = Math.max(a.length, b.length);
  const cenasAlteradas = [];
  for (let i = 0; i < maxLen; i += 1) {
    if (JSON.stringify(a[i] || null) !== JSON.stringify(b[i] || null)) {
      cenasAlteradas.push(i);
    }
  }
  return {
    houveMudanca: cenasAlteradas.length > 0,
    cenasAlteradas,
    totalAntes: a.length,
    totalDepois: b.length
  };
}

export function avaliarScoreQualidadeFinal(producao = {}) {
  const scenes = Array.isArray(producao?.scenes) ? producao.scenes : [];
  const sceneDurations = Array.isArray(producao?.sceneDurations) ? producao.sceneDurations : [];
  const auditoria = auditarContinuidadeProjeto({
    scenes,
    sceneDurations,
    characters: Array.isArray(producao?.characters) ? producao.characters : []
  });

  let score = 100;
  const penalidadeAlertas = (auditoria?.alertas?.length || 0) * 12;
  score -= penalidadeAlertas;
  if (producao?.legendas?.aprovado === false) score -= 15;
  if (!scenes.length) score = 0;

  const scoreFinal = Math.max(0, Math.min(100, score));
  return {
    score: scoreFinal,
    aprovado: scoreFinal >= 70,
    alertasContinuidade: auditoria?.alertas?.length || 0,
    classificacao: scoreFinal >= 90 ? 'excelente' : scoreFinal >= 70 ? 'bom' : 'requer_revisao'
  };
}
