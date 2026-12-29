import { listarTemplates, aplicarTemplate } from '../../modules/templates/templateCatalog.js';
import { buscarRecursosCatalogo } from '../../modules/library/assetCatalog.js';

export function TemplatesCatalogPanel({
  personagens,
  buscaRecurso,
  onChangeBuscaRecurso,
  onApplyTemplate
}) {
  const resultados = buscaRecurso.trim()
    ? buscarRecursosCatalogo({ query: buscaRecurso })
    : [];

  return (
    <div style={{ margin: '10px 0 16px', padding: 12, borderRadius: 10, background: '#0d0d0d', border: '1px solid #262626' }}>
      <div style={{ fontSize: 12, color: '#a3a3a3', marginBottom: 8 }}>Templates rápidos (editáveis, custo zero):</div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {listarTemplates().map(tpl => (
          <button
            key={tpl.id}
            type="button"
            className="ms-pill"
            onClick={() => {
              const aplicado = aplicarTemplate(tpl.id, personagens);
              onApplyTemplate(aplicado);
            }}
          >
            {tpl.nome}
          </button>
        ))}
      </div>
      <input
        type="search"
        className="ms-input"
        value={buscaRecurso}
        onChange={e => onChangeBuscaRecurso(e.target.value)}
        placeholder="Buscar recursos (personagem, cor, template)..."
        style={{ marginTop: 10 }}
      />
      {buscaRecurso.trim() && (
        <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {resultados.slice(0, 8).map(item => (
            <span key={item.id} className="ms-badge" title={item.descricao}>
              {item.categoria}: {item.nome}
            </span>
          ))}
          {resultados.length === 0 && (
            <span style={{ fontSize: 12, color: '#a3a3a3' }}>Nenhum recurso encontrado.</span>
          )}
        </div>
      )}
    </div>
  );
}
