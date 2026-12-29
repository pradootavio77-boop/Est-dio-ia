import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command, mode }) => {
  const arquivoEnv = loadEnv(mode, process.cwd(), 'VITE_');
  const env = { ...arquivoEnv, ...process.env };

  if (command === 'build') {
    const obrigatorias = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLIC'];
    const faltando = obrigatorias.filter(nome => !String(env[nome] || '').trim());
    if (faltando.length) {
      throw new Error(
        `Build interrompido: variáveis obrigatórias ausentes: ${faltando.join(', ')}. ` +
        'Defina-as no ambiente de build (Vercel, Cloudflare, Render ou Docker) antes de gerar o bundle.'
      );
    }
  }

  return {
    plugins: [react()],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-three',
                test: /[\\/]node_modules[\\/]three[\\/]/
              },
              {
                name: 'vendor-remotion',
                test: /[\\/]node_modules[\\/](remotion|@remotion)[\\/]/
              },
              {
                name: 'vendor-supabase',
                test: /[\\/]node_modules[\\/]@supabase[\\/]/
              },
              {
                name: 'vendor-react',
                test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/
              }
            ]
          }
        }
      }
    },
    server: {
      host: '0.0.0.0',
      port: 5173
    },
    preview: {
      host: '0.0.0.0',
      port: 4173
    }
  };
});
