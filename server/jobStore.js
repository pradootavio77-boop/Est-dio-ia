// Armazém em disco dos jobs de renderização, para a fila sobreviver a reinícios.
// Fica FORA de OUTPUT_DIR (que é público em /videos).
// Em hospedagem com disco efêmero (ex.: Render free) os arquivos se perdem
// quando a instância é recriada: nesse caso use um volume persistente.
import fs from 'node:fs';
import path from 'node:path';

const ID_VALIDO = /^[A-Za-z0-9_-]+$/;

export function criarArmazemJobs(diretorio) {
  function caminho(id, tipo) {
    if (!ID_VALIDO.test(String(id))) throw new Error('ID de job inválido.');
    return path.join(diretorio, `${id}.${tipo}.json`);
  }

  // Escrita atômica: um reinício no meio da gravação não corrompe o arquivo.
  function gravar(destino, valor) {
    fs.mkdirSync(diretorio, { recursive: true });
    const temporario = `${destino}.tmp`;
    fs.writeFileSync(temporario, JSON.stringify(valor));
    fs.renameSync(temporario, destino);
  }

  function ler(arquivo) {
    try {
      return JSON.parse(fs.readFileSync(arquivo, 'utf8'));
    } catch {
      return null;
    }
  }

  const removerPayload = id => fs.rmSync(caminho(id, 'payload'), { force: true });

  return {
    salvarEstado: job => gravar(caminho(job.id, 'estado'), job),
    salvarPayload: (id, opcoes) => gravar(caminho(id, 'payload'), opcoes),
    lerPayload: id => ler(caminho(id, 'payload')),
    removerPayload,
    remover(id) {
      removerPayload(id);
      fs.rmSync(caminho(id, 'estado'), { force: true });
    },
    listarEstados() {
      let nomes;
      try {
        nomes = fs.readdirSync(diretorio);
      } catch {
        return [];
      }
      return nomes
        .filter(nome => nome.endsWith('.estado.json'))
        .map(nome => ler(path.join(diretorio, nome)))
        .filter(job => job && ID_VALIDO.test(String(job.id || '')));
    }
  };
}
