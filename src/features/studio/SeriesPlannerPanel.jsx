import { adicionarEpisodio, validarContinuidadeSerie } from '../../modules/series/seriesPlanner.js';

export function SeriesPlannerPanel({
  serieAtual,
  tituloEpisodio,
  cenas,
  personagens,
  onChangeTituloEpisodio,
  onUpdateSerie,
  onNotify
}) {
  const validacao = serieAtual.episodios.length > 0
    ? validarContinuidadeSerie(serieAtual)
    : null;

  return (
    <details style={{ marginTop: 18, padding: 12, borderRadius: 10, background: '#0d0d0d', border: '1px solid #262626' }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
        📺 Planejador de série e episódios ({serieAtual.episodios.length} ep.)
      </summary>
      <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
        <input
          className="ms-input"
          value={tituloEpisodio}
          onChange={e => onChangeTituloEpisodio(e.target.value)}
          placeholder="Título do novo episódio..."
        />
        <button
          type="button"
          className="ms-btn ms-btn-secondary"
          disabled={!cenas.length}
          onClick={() => {
            const base = serieAtual.elencoRecorrente.length
              ? serieAtual
              : { ...serieAtual, elencoRecorrente: personagens.map(p => String(p.id)) };
            const proxima = adicionarEpisodio(base, {
              titulo: tituloEpisodio.trim() || `Episódio ${base.episodios.length + 1}`,
              scenes: cenas,
              personagensIds: personagens.map(p => String(p.id))
            });
            onUpdateSerie(proxima);
            onChangeTituloEpisodio('');
            onNotify(`Episódio ${proxima.episodios[proxima.episodios.length - 1].codigo} adicionado ao planejamento local.`);
          }}
        >
          Registrar cenas atuais como episódio
        </button>
        {validacao && (
          <div style={{ fontSize: 12, color: '#d4d4d8' }}>
            <div style={{ marginBottom: 4 }}>
              Continuidade: {validacao.consistente ? '✓ consistente' : `${validacao.alertas.length} alerta(s)`}
            </div>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {serieAtual.episodios.map(ep => (
                <li key={ep.codigo}>{ep.codigo} — {ep.titulo} ({ep.totalCenas} cenas)</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
