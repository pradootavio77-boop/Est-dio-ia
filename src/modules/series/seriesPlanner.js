// Departamento 21 — Filmes e Séries
// Gestão local de temporadas, episódios, elenco recorrente e continuidade entre episódios.

export function criarSerie({
  id = '',
  titulo = 'Nova Série',
  temporada = 1,
  elencoRecorrente = [],
  cenariosRecorrentes = []
} = {}) {
  return {
    id: id || `serie-${Date.now()}`,
    titulo: String(titulo || 'Nova Série').trim(),
    temporada: Math.max(1, Number(temporada) || 1),
    elencoRecorrente: Array.isArray(elencoRecorrente) ? [...new Set(elencoRecorrente.map(String))] : [],
    cenariosRecorrentes: Array.isArray(cenariosRecorrentes) ? [...new Set(cenariosRecorrentes.map(String))] : [],
    episodios: []
  };
}

export function adicionarEpisodio(serie, {
  titulo = 'Episódio sem título',
  sinopse = '',
  scenes = [],
  personagensIds = [],
  cenariosIds = []
} = {}) {
  const numero = (serie.episodios?.length || 0) + 1;
  const episodio = {
    numero,
    codigo: `T${String(serie.temporada).padStart(2, '0')}E${String(numero).padStart(2, '0')}`,
    titulo: String(titulo).trim(),
    sinopse: String(sinopse).trim(),
    totalCenas: Array.isArray(scenes) ? scenes.length : 0,
    personagensIds: [...new Set((personagensIds || []).map(String))],
    cenariosIds: [...new Set((cenariosIds || []).map(String))]
  };

  return {
    ...serie,
    episodios: [...(serie.episodios || []), episodio]
  };
}

export function validarContinuidadeSerie(serie) {
  const alertas = [];
  const elenco = new Set((serie?.elencoRecorrente || []).map(String));
  for (const ep of serie?.episodios || []) {
    if (elenco.size > 0 && ep.personagensIds.length > 0) {
      const foraDoElenco = ep.personagensIds.filter(id => !elenco.has(String(id)));
      if (foraDoElenco.length > 0) {
        alertas.push({
          codigo: 'PERSONAGEM_NAO_REGISTRADO',
          episodio: ep.codigo,
          ids: foraDoElenco
        });
      }
    }
    if (ep.totalCenas === 0) {
      alertas.push({
        codigo: 'EPISODIO_SEM_CENAS',
        episodio: ep.codigo
      });
    }
  }
  return {
    consistente: alertas.length === 0,
    totalEpisodios: (serie?.episodios || []).length,
    alertas
  };
}
