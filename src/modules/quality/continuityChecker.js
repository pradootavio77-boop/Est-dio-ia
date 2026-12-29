// Departamento 30 — Qualidade, Continuidade e Inteligência
// Auditor local (custo $0) que verifica continuidade visual, câmera, falas, oradores e ritmo.

const CPS_MAXIMO_CONFORTAVEL = 20;

export function auditarContinuidadeProjeto({
  scenes = [],
  sceneDurations = [],
  characters = []
} = {}) {
  const lista = Array.isArray(scenes) ? scenes : [];
  const alertas = [];
  const idsPersonagens = new Set((Array.isArray(characters) ? characters : []).map(c => String(c.id)));

  if (lista.length === 0) {
    alertas.push({
      nivel: 'warning',
      codigo: 'SEM_CENAS',
      cenaIndex: -1,
      mensagem: 'O projeto ainda não possui cenas para auditar.'
    });
  }

  let cameraAnterior = '';
  for (let i = 0; i < lista.length; i += 1) {
    const cena = lista[i] || {};
    const dur = Math.max(1, Number(sceneDurations[i] ?? cena.durationInSeconds) || 5);
    const fala = String(cena.dialogue || '').trim();
    const num = i + 1;

    if (!String(cena.name || '').trim() && !String(cena.description || '').trim() && !fala) {
      alertas.push({
        nivel: 'error',
        codigo: 'CENA_VAZIA',
        cenaIndex: i,
        mensagem: `Cena ${num}: sem título, descrição ou fala.`
      });
    }

    if (cena.camera && cena.camera === cameraAnterior) {
      alertas.push({
        nivel: 'warning',
        codigo: 'CAMERA_REPETIDA',
        cenaIndex: i,
        mensagem: `Cena ${num}: repete o mesmo movimento de câmera (${cena.camera}) da cena anterior.`
      });
    }
    cameraAnterior = cena.camera || '';

    if (fala) {
      const cps = fala.length / dur;
      if (cps > CPS_MAXIMO_CONFORTAVEL) {
        alertas.push({
          nivel: 'warning',
          codigo: 'FALA_LONGA_DEMAIS',
          cenaIndex: i,
          mensagem: `Cena ${num}: fala rápida (${cps.toFixed(1)} caracteres/s). Considere aumentar a duração acima de ${dur.toFixed(1)}s.`
        });
      }
      if (cena.speakerId && idsPersonagens.size > 0 && !idsPersonagens.has(String(cena.speakerId))) {
        alertas.push({
          nivel: 'error',
          codigo: 'ORADOR_AUSENTE',
          cenaIndex: i,
          mensagem: `Cena ${num}: o orador selecionado não existe na lista de personagens do projeto.`
        });
      }
    }

    if (Array.isArray(cena.characterIds) && idsPersonagens.size > 0) {
      const inexistentes = cena.characterIds.filter(id => !idsPersonagens.has(String(id)));
      if (inexistentes.length > 0) {
        alertas.push({
          nivel: 'warning',
          codigo: 'PERSONAGEM_REMOVIDO',
          cenaIndex: i,
          mensagem: `Cena ${num}: referencia ${inexistentes.length} personagem(ns) não encontrado(s).`
        });
      }
    }
  }

  const erros = alertas.filter(a => a.nivel === 'error').length;
  const avisos = alertas.filter(a => a.nivel === 'warning').length;
  const score = Math.max(0, Math.min(100, 100 - erros * 20 - avisos * 7));

  return {
    score,
    status: erros > 0 ? 'atencao' : avisos > 0 ? 'bom_com_avisos' : 'excelente',
    resumo: {
      totalCenas: lista.length,
      erros,
      avisos
    },
    alertas
  };
}
