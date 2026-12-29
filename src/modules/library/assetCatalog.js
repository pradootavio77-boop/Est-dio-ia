// Departamento 18 — Biblioteca Unificada de Recursos
// Catálogo pesquisável que reúne presets de personagens, gradações de cor e templates.

import { PERSONAGENS_PRESETS } from '../characters/presets.js';
import { PRESETS_COR } from '../vfx/postProcessing.js';
import { listarTemplates } from '../templates/templateCatalog.js';

export function construirCatalogoRecursos() {
  const itens = [];

  for (const p of PERSONAGENS_PRESETS) {
    itens.push({
      id: `char:${p.id}`,
      categoria: 'personagem',
      nome: p.name,
      descricao: `${p.style} • ${p.bodyType || 'padrão'}`,
      tags: ['personagem', String(p.style || '').toLowerCase(), String(p.id).toLowerCase()]
    });
  }

  for (const [id, cfg] of Object.entries(PRESETS_COR)) {
    itens.push({
      id: `cor:${id}`,
      categoria: 'cor',
      nome: cfg.label || id,
      descricao: `Gradação de cor (${id})`,
      tags: ['cor', 'pos_producao', 'filtro', id.toLowerCase()]
    });
  }

  for (const tpl of listarTemplates()) {
    itens.push({
      id: `tpl:${tpl.id}`,
      categoria: 'template',
      nome: tpl.nome,
      descricao: `${tpl.aspectRatio} • ${tpl.totalCenas} cenas`,
      tags: ['template', tpl.videoType, tpl.aspectRatio, tpl.id.toLowerCase()]
    });
  }

  return itens;
}

export function buscarRecursosCatalogo({ query = '', categoria = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const cat = String(categoria || '').trim().toLowerCase();
  return construirCatalogoRecursos().filter(item => {
    if (cat && item.categoria !== cat) return false;
    if (!q) return true;
    return (
      item.nome.toLowerCase().includes(q) ||
      item.descricao.toLowerCase().includes(q) ||
      item.tags.some(t => t.includes(q))
    );
  });
}
