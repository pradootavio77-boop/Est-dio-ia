// Ciclo 16 — Planejador de Produção em Lote para Séries e Episódios

import { validarContinuidadeSerie } from './seriesPlanner.js';

export function gerarLoteExportacaoSerie(serie = {}, { formatos = ['16:9'], resolucao = '1080p' } = {}) {
  const episodios = Array.isArray(serie?.episodios) ? serie.episodios : [];
  const listaFormatos = Array.isArray(formatos) && formatos.length ? formatos : ['16:9'];
  const jobs = [];

  for (const ep of episodios) {
    for (const formato of listaFormatos) {
      jobs.push({
        id: `${ep.codigo || ep.titulo}-${formato}`.toLowerCase().replace(/[^a-z0-9_-]/g, '-'),
        serieTitulo: serie.titulo || 'Série',
        episodioCodigo: ep.codigo || 'EP',
        episodioTitulo: ep.titulo || 'Episódio',
        formato,
        resolucao,
        totalCenas: Number(ep.totalCenas) || (Array.isArray(ep.scenes) ? ep.scenes.length : 0),
        status: 'planejado'
      });
    }
  }

  return {
    serieTitulo: serie.titulo || 'Série',
    totalEpisodios: episodios.length,
    totalJobs: jobs.length,
    continuidade: validarContinuidadeSerie(serie),
    jobs
  };
}
