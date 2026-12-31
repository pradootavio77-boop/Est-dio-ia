import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Valores públicos fictícios: o objetivo é provar que o bundle contém a
// aplicação React completa quando as variáveis de build existem.
process.env.VITE_SUPABASE_URL ||= 'https://verify-build.supabase.co';
process.env.VITE_SUPABASE_PUBLIC ||= 'verify-public-anon-key';
process.env.VITE_VOICE_API_URL ||= 'https://verify-build.onrender.com';

const outDir = await mkdtemp(path.join(os.tmpdir(), 'estudio-build-check-'));

try {
  await build({
    root,
    logLevel: 'warn',
    build: { outDir, emptyOutDir: true }
  });

  const indexHtml = await readFile(path.join(outDir, 'index.html'), 'utf8');
  const assetsDir = path.join(outDir, 'assets');
  const arquivos = (await readdir(assetsDir)).filter(nome => nome.endsWith('.js'));
  const scripts = await Promise.all(
    arquivos.map(async nome => ({ nome, conteudo: await readFile(path.join(assetsDir, nome), 'utf8') }))
  );
  const todoJs = scripts.map(item => item.conteudo).join('\n');

  const obrigatorios = [
    ['createRoot(', 'chamada de inicialização do React'],
    ['Entrar na conta', 'tela de autenticação'],
    ['Equipe IA', 'painel dos agentes'],
    ['Meus vídeos', 'biblioteca de vídeos'],
    ['verify-build.supabase.co', 'URL pública do Supabase embutida'],
    ['verify-build.onrender.com', 'URL pública do backend embutida']
  ];
  const faltando = obrigatorios.filter(([marcador]) => !todoJs.includes(marcador));
  if (faltando.length) {
    throw new Error(
      'Bundle sem a aplicação completa. Marcadores ausentes: ' +
      faltando.map(([m, d]) => `${m} (${d})`).join(', ')
    );
  }
  if (!/<script[^>]+src="\/assets\/index-[^"]+\.js"/.test(indexHtml)) {
    throw new Error('index.html não referencia o bundle principal da aplicação.');
  }
  const principal = scripts.find(item => /index-[^"]+\.js$/.test(item.nome));
  const totalJsBytes = scripts.reduce((acc, item) => acc + item.conteudo.length, 0);
  if (!principal || principal.conteudo.length < 20000 || totalJsBytes < 500000) {
    throw new Error('Bundle principal ausente ou tamanho total JS menor que o esperado para a aplicação.');
  }

  console.log(`Build verificado: ${principal.nome} (${principal.conteudo.length} bytes; total JS ${totalJsBytes} bytes em ${scripts.length} chunks), aplicação e marcadores presentes.`);
} finally {
  await rm(outDir, { recursive: true, force: true });
}
