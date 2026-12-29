// Ciclo 11 — Biblioteca de Cenários e Mundos 3D
// Ambientes internos/externos, clima/partículas, validação GLB/glTF e detecção simples de colisão AABB.

export const BIBLIOTECA_MUNDOS = [
  { id: 'cidade_noite', nome: 'Cidade à Noite', categoria: 'urbano', ambiente: 'externo', climaPadrao: 'chuva_leve', iluminacao: 'neon_noturno' },
  { id: 'escritorio_moderno', nome: 'Escritório Moderno', categoria: 'interno', ambiente: 'interno', climaPadrao: 'limpo', iluminacao: 'estudio_claro' },
  { id: 'escola_sala', nome: 'Sala de Aula', categoria: 'interno', ambiente: 'interno', climaPadrao: 'limpo', iluminacao: 'natural_janela' },
  { id: 'floresta_neblina', nome: 'Floresta Mágica', categoria: 'natural', ambiente: 'externo', climaPadrao: 'poeira', iluminacao: 'raios_sol' },
  { id: 'praia_por_do_sol', nome: 'Praia ao Pôr do Sol', categoria: 'natural', ambiente: 'externo', climaPadrao: 'vento', iluminacao: 'hora_dourada' },
  { id: 'castelo_historico', nome: 'Castelo Histórico', categoria: 'historico', ambiente: 'externo', climaPadrao: 'neblina', iluminacao: 'dramatica_tochas' },
  { id: 'estacao_espacial', nome: 'Estação Espacial', categoria: 'futurista', ambiente: 'interno', climaPadrao: 'limpo', iluminacao: 'frio_scifi' },
  { id: 'metropole_futuro', nome: 'Metrópole Futurista', categoria: 'futurista', ambiente: 'externo', climaPadrao: 'chuva', iluminacao: 'cyber_contraste' }
];

export function buscarMundosBiblioteca({ categoria = '', ambiente = '', query = '' } = {}) {
  const cat = String(categoria || '').toLowerCase().trim();
  const amb = String(ambiente || '').toLowerCase().trim();
  const q = String(query || '').toLowerCase().trim();

  return BIBLIOTECA_MUNDOS.filter(item => {
    if (cat && item.categoria !== cat) return false;
    if (amb && item.ambiente !== amb) return false;
    if (q && !`${item.nome} ${item.categoria} ${item.iluminacao}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function validarAssetAmbiente3D({ nomeArquivo = '', tamanhoBytes = 0 } = {}) {
  const ext = String(nomeArquivo || '').toLowerCase().split('?')[0].split('.').pop();
  const okExt = ext === 'glb' || ext === 'gltf';
  const maxBytes = 80 * 1024 * 1024;
  const bytes = Number(tamanhoBytes) || 0;
  const erros = [];
  if (!okExt) erros.push('Use apenas cenários/objetos 3D nos formatos .glb ou .gltf.');
  if (bytes > maxBytes) erros.push('Asset 3D excede o limite de 80 MB.');
  return { valido: erros.length === 0, formato: okExt ? ext : null, erros };
}

/**
 * Verificação leve de colisão AABB (Axis-Aligned Bounding Box) entre dois objetos 3D.
 */
export function verificarColisaoProps(a = {}, b = {}) {
  const posA = a.position || { x: 0, y: 0, z: 0 };
  const posB = b.position || { x: 0, y: 0, z: 0 };
  const sizeA = a.size || { w: 1, h: 1, d: 1 };
  const sizeB = b.size || { w: 1, h: 1, d: 1 };

  const dx = Math.abs((Number(posA.x) || 0) - (Number(posB.x) || 0));
  const dy = Math.abs((Number(posA.y) || 0) - (Number(posB.y) || 0));
  const dz = Math.abs((Number(posA.z) || 0) - (Number(posB.z) || 0));

  const overlapX = dx < ((Number(sizeA.w) || 1) + (Number(sizeB.w) || 1)) / 2;
  const overlapY = dy < ((Number(sizeA.h) || 1) + (Number(sizeB.h) || 1)) / 2;
  const overlapZ = dz < ((Number(sizeA.d) || 1) + (Number(sizeB.d) || 1)) / 2;

  return {
    colidiu: overlapX && overlapY && overlapZ,
    distanciaCentro: Number(Math.sqrt(dx * dx + dy * dy + dz * dz).toFixed(3))
  };
}
