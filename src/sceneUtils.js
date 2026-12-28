// Utilidades puras do editor de cenas (testáveis sem navegador).

export const DURACAO_MINIMA_CENA = 1;
export const DURACAO_MAXIMA_CENA = 300;
export const DURACAO_PADRAO_CENA = 5;

export function limitarDuracao(valor, padrao = DURACAO_PADRAO_CENA) {
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return padrao;
  return Math.min(DURACAO_MAXIMA_CENA, Math.max(DURACAO_MINIMA_CENA, numero));
}

// Garante uma duração válida para cada cena existente, preenchendo lacunas com o padrão.
export function normalizarDuracoes(duracoes = [], quantidade = 0, padrao = DURACAO_PADRAO_CENA) {
  const lista = Array.isArray(duracoes) ? duracoes : [];
  const total = Math.max(0, Math.trunc(Number(quantidade) || 0));
  const saida = [];

  for (let i = 0; i < total; i += 1) {
    const numero = Number(lista[i]);
    saida.push(
      Number.isFinite(numero) && numero > 0
        ? limitarDuracao(numero, padrao)
        : padrao
    );
  }

  return saida;
}

export function moverItem(lista, indice, direcao) {
  if (!Array.isArray(lista)) return [];
  const copia = [...lista];
  const origem = Math.trunc(Number(indice));
  const destino = origem + Math.trunc(Number(direcao));

  if (
    !Number.isFinite(origem) ||
    !Number.isFinite(destino) ||
    origem < 0 ||
    origem >= copia.length ||
    destino < 0 ||
    destino >= copia.length
  ) {
    return copia;
  }

  [copia[origem], copia[destino]] = [copia[destino], copia[origem]];
  return copia;
}
