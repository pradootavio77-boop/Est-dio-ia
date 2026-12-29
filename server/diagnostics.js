// Departamento 29 — Administração SaaS & Diagnóstico Local
// Agrega saúde do sistema e status dos 30 departamentos sem expor segredos ou chaves.

import { EQUIPES_OPERACAO, DEPARTAMENTOS_OPERACAO, resumirDepartamentos } from './teamCoordinator.js';

export function coletarDiagnosticoSistema({
  renderWorkers = 1,
  quotaDiariaTotal = 60,
  quotaDiaria3D = 12,
  filaAtual = 0
} = {}) {
  const resumoDepts = resumirDepartamentos(DEPARTAMENTOS_OPERACAO);
  return {
    ok: resumoDepts.conflitos === 0,
    geradoEm: new Date().toISOString(),
    equipesLegadas: EQUIPES_OPERACAO.length,
    departamentos: resumoDepts,
    render: {
      workers: Math.max(1, Number(renderWorkers) || 1),
      quotaDiariaTotal: Math.max(1, Number(quotaDiariaTotal) || 60),
      quotaDiaria3D: Math.max(1, Number(quotaDiaria3D) || 12),
      filaAtual: Math.max(0, Number(filaAtual) || 0)
    },
    cobrancaAtiva: false,
    modoEconomicoGratuito: true
  };
}
