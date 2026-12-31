import { useState } from 'react';
import { montarProducaoInteligente } from '../../modules/studio/smartStudioEngine.js';

export function SmartStudioPanel({
  ideia,
  roteiroProprio,
  cenas,
  personagens,
  videoType,
  aspectRatio,
  onApplyProduction,
  onNotify
}) {
  const [plano, setPlano] = useState(null);
  const [erro, setErro] = useState('');

  const temEntrada = Boolean((ideia || '').trim() || (roteiroProprio || '').trim() || cenas.length > 0);

  function gerarPlanoLocal() {
    setErro('');
    try {
      const resultado = montarProducaoInteligente({
        ideia: (roteiroProprio || '').trim() || (ideia || '').trim(),
        scenes: cenas.length > 0 ? cenas : [],
        characters: personagens,
        videoType,
        aspectRatio
      });
      setPlano(resultado);
      onNotify?.(`Plano inteligente montado: ${resultado.totalCenas} cenas (${resultado.duracaoTotalSegundos}s).`);
    } catch (e) {
      setErro(e.message || 'Não foi possível montar a produção inteligente.');
    }
  }

  return (
    <details style={{ marginTop: 14, padding: 12, borderRadius: 10, background: '#0d0d0d', border: '1px solid #262626' }}>
      <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
        ✨ Estúdio Inteligente (ideia → direção → revisão pré-exportação)
      </summary>
      <div style={{ marginTop: 10, display: 'grid', gap: 10 }}>
        <div style={{ fontSize: 12, color: '#a3a3a3' }}>
          Analisa gênero e público, organiza em 3 atos, planeja direção, cenários, legendas SRT e continuidade localmente (custo zero).
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="ms-btn ms-btn-secondary"
            disabled={!temEntrada}
            onClick={gerarPlanoLocal}
          >
            Montar plano de produção
          </button>
          {plano && (
            <button
              type="button"
              className="ms-btn-primary"
              onClick={() => onApplyProduction(plano)}
            >
              Aplicar no projeto
            </button>
          )}
        </div>
        {erro && (
          <div style={{ fontSize: 12, color: '#fca5a5' }}>{erro}</div>
        )}
        {plano && (
          <div style={{ fontSize: 12, color: '#d4d4d8', display: 'grid', gap: 6, borderTop: '1px solid #262626', paddingTop: 8 }}>
            <div>
              <strong>Gênero:</strong> {plano.genero} · <strong>Público:</strong> {plano.publicoAlvo} · <strong>Duração:</strong> {plano.duracaoTotalSegundos}s
            </div>
            <div>
              <strong>Sugestão:</strong> {plano.videoType} ({plano.aspectRatio}) · <strong>Trilha:</strong> {plano.trilhaSugerida} ·{' '}
              <strong>Status:</strong> {plano.prontoParaExportar ? '✓ pronto para exportar' : '⚠ revisar alertas'}
            </div>
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {plano.checklistRevisao.map(item => (
                <li key={item.item}>{item.ok ? '✓' : '⚠'} {item.item}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  );
}
