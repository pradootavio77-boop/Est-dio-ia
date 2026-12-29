// Equipe 4 — Imagens e Geração Visual
// Construtor determinístico de prompts consistentes para personagem e cenário + validação de upscale.

export function construirPromptPersonagem(personagem = {}, estilo = 'P&B cinematográfico') {
  const nome = personagem.name || 'Personagem';
  const partes = [
    `${nome}, ${personagem.gender || 'neutro'}, porte ${personagem.bodyType || 'padrão'}`,
    personagem.hairStyle ? `cabelo ${personagem.hairStyle} (${personagem.hairColor || 'escuro'})` : '',
    personagem.outfitColor ? `figurino cor ${personagem.outfitColor}` : '',
    Array.isArray(personagem.accessoriesList) && personagem.accessoriesList.length
      ? `acessórios: ${personagem.accessoriesList.join(', ')}`
      : '',
    `estilo ${estilo}`,
    'enquadramento limpo, consistência visual entre cenas'
  ].filter(Boolean);
  return partes.join(', ');
}

export function construirPromptCenario(cena = {}, cenarioInfo = null) {
  const partes = [
    cena.name ? `Cenário: ${cena.name}` : 'Cenário cinematográfico',
    cena.description || '',
    cenarioInfo?.bioma ? `bioma ${cenarioInfo.bioma}` : '',
    cenarioInfo?.clima && cenarioInfo.clima !== 'limpo' ? `clima ${cenarioInfo.clima}` : '',
    'iluminação de três pontos, profundidade de campo, alta definição'
  ].filter(Boolean);
  return partes.join('. ');
}

export function planejarUpscaleImagem({ width = 1024, height = 1024, target = '1080p' } = {}) {
  const w = Math.max(1, Number(width) || 1024);
  const h = Math.max(1, Number(height) || 1024);
  const minTarget = target === '4k' ? 2160 : 1080;
  const fator = Math.max(1, Math.min(4, Math.ceil(minTarget / Math.min(w, h))));
  return {
    origem: { width: w, height: h },
    destino: { width: w * fator, height: h * fator },
    fator,
    precisaUpscale: fator > 1
  };
}
