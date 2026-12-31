// Departamento 8 — Sistema de Referências Visuais
// Validador local de referências (segurança, tamanho, tipo e consistência entre cenas).

export const TIPOS_REFERENCIA_VALIDOS = ['personagem', 'cenario', 'iluminacao', 'composicao', 'estilo'];
const MIMES_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp']);
const LIMITE_BYTES_PADRAO = 4 * 1024 * 1024;

export function validarReferenciaVisual(ref = {}, { maxBytes = LIMITE_BYTES_PADRAO } = {}) {
  const erros = [];
  const dataUrl = String(ref.dataUrl || '').trim();
  const tipo = TIPOS_REFERENCIA_VALIDOS.includes(ref.tipo) ? ref.tipo : 'estilo';

  if (!dataUrl) {
    erros.push('Referência sem imagem.');
  } else {
    const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      erros.push('Formato inválido. Use data URL base64 de JPG, PNG ou WEBP.');
    } else {
      const mime = match[1];
      const base64 = match[2];
      if (!MIMES_PERMITIDOS.has(mime)) {
        erros.push(`Tipo MIME não permitido: ${mime}`);
      }
      const bytesEstimados = Math.floor((base64.length * 3) / 4);
      if (bytesEstimados > maxBytes) {
        erros.push(`Imagem excede o limite de ${(maxBytes / (1024 * 1024)).toFixed(1)} MB.`);
      }
    }
  }

  return {
    valida: erros.length === 0,
    erros,
    referencia: {
      id: String(ref.id || `ref-${Date.now()}`),
      tipo,
      rotulo: String(ref.rotulo || `Referência (${tipo})`).trim().slice(0, 80),
      projetoId: ref.projetoId ? String(ref.projetoId) : null
    }
  };
}

export function agruparReferenciasPorTipo(referencias = []) {
  const grupos = {};
  for (const tipo of TIPOS_REFERENCIA_VALIDOS) {
    grupos[tipo] = [];
  }
  for (const ref of Array.isArray(referencias) ? referencias : []) {
    const chave = TIPOS_REFERENCIA_VALIDOS.includes(ref?.tipo) ? ref.tipo : 'estilo';
    grupos[chave].push(ref);
  }
  return grupos;
}
