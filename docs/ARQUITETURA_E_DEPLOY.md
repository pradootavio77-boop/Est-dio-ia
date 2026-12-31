# Arquitetura, Deploy e Escala — Estúdio IA

Este documento resume como publicar, configurar e operar o **Estúdio IA** com segurança, além das limitações reais que precisam ser validadas antes de anunciar capacidade comercial ou uso em larga escala.

## 1. Banco de Dados (Supabase)

1. Abra o **SQL Editor** do seu projeto Supabase.
2. Execute o conteúdo de [`supabase/schema.sql`](../supabase/schema.sql).
   - O script é **idempotente** e cria:
     - `personagens` (RLS isolada por `auth.uid() = user_id`)
     - `projetos` (RLS isolada por `auth.uid() = user_id`)
     - `ai_connections` (RLS ativa **sem** policies públicas: somente `SUPABASE_SERVICE_ROLE_KEY` no backend lê/grava chaves criptografadas)
     - `agent_runs` (histórico dos 12 agentes; cliente só lê os próprios registros)
     - `render_jobs` (status/progresso da fila MP4; cliente só lê os próprios jobs)
     - `videos_finais` (metadados da biblioteca persistente de vídeos finais)
3. **Storage (opcional para vídeos em nuvem):**
   - Crie um bucket **privado** chamado `videos-finais`.
   - Configure policy onde apenas o dono acessa a pasta `${auth.uid()}/...`.
4. **Recuperação de senha:**
   - Em *Authentication → URL Configuration*, adicione a URL publicada do frontend (Vercel) em *Redirect URLs*.

## 2. Backend (Render / Docker)

O blueprint [`render.yaml`](../render.yaml) declara as variáveis necessárias com `sync: false` para que nenhum segredo entre no repositório.

Configure no painel do Render:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (**somente servidor, nunca no frontend**)
- `AI_ENCRYPTION` (64 caracteres hexadecimais = 32 bytes para AES-256-GCM)
- `ALLOWED_ORIGINS` (ex.: `https://est-dio-ia-green.vercel.app`)
- `REQUIRE_AUTH_MEDIA=true`
- `RENDER_CONCURRENCY=1`
- `MAX_RENDER_TIMEOUT_MS=600000`
- `TEMP_MAX_AGE_MS=7200000` (áudios temporários TTS/testes: 2h)
- `VIDEO_MAX_AGE_MS=604800000` (vídeos finais MP4: 7 dias)

> **Atenção sobre o plano gratuito (`plan: free`):**
> O plano gratuito do Render possui pouca RAM (512 MB), CPU compartilhada e hibernação por inatividade. Isso é suficiente para testar rotas HTTP leves, mas **pode matar processos do Remotion + Chromium + FFmpeg** durante renderizações reais. Para produção e estabilidade de MP4, recomenda-se migrar para um plano com mais RAM/CPU ou um worker dedicado com volume persistente em `OUTPUT_DIR`.

## 3. Frontend (Vercel)

Variáveis de ambiente na Vercel:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLIC` (chave `anon` pública)
- `VITE_VOICE_API_URL` (URL do backend no Render)

**Nunca** coloque `SUPABASE_SERVICE_ROLE_KEY`, `AI_ENCRYPTION` ou chaves de IA no frontend.

## 4. Ollama opcional (modelos abertos em servidor próprio)

O Estúdio IA agora possui o provedor `ollama` em `server/aiProviders.js`:

- Configure no servidor:
  - `OLLAMA_BASE_URL` (ex.: `http://ip-privado:11434` ou túnel seguro)
  - `OLLAMA_DEFAULT_MODEL` (ex.: `qwen2.5:7b`)
  - `OLLAMA_API_KEY` (opcional, se houver proxy autenticado)
- Quando configurado, o cliente **não precisa** informar chave de API para usar o Ollama.
- **Limitação explícita:** o Ollama atende **texto/estruturação/roteiro/storyboard**. Ele **não** é gerador de vídeo completo; para imagens/vídeo use motores especializados (ex.: Gemini Image já integrado, ou futuros motores de vídeo dedicados).

## 5. Fila de Renderização e Escala

Endpoints disponíveis:

- `POST /api/render/jobs` — enfileira renderização e devolve `202` + `job.id` imediatamente.
- `GET /api/render/jobs/:id` — acompanha `status` (`em_fila`, `renderizando`, `concluido`, `erro`), `progresso` (0–100%), `videoUrl` e `metricas`.
- `GET /api/render/jobs` — lista jobs do usuário.
- `GET /api/render/metricas` — informa uso de memória (`rssMb`, `heapUsedMb`), uptime e tamanho da fila.
- `POST /api/render` — mantido para compatibilidade síncrona.

### Meta inicial de referência: até 50 vídeos curtos/dia

Antes de anunciar capacidade ou "experiência ilimitada":
1. Meça tempo médio, pico de RAM/CPU e tamanho do MP4 por vídeo usando `GET /api/render/metricas` e `render_jobs.metricas`.
2. Execute teste de carga com 2–5 usuários simultâneos enfileirando jobs.
3. Dimensione fila persistente (ex.: Redis/BullMQ ou worker dedicado) caso a fila em memória não baste.
4. Garanta armazenamento persistente (volume ou Supabase Storage) para que vídeos finais sobrevivam a reinícios do servidor.

## 6. Recuperação de Falhas e Backups

- **Falha de banco/tabela ausente:** `/api/agentes/execucoes` e `render-service.js` funcionam com fallback em memória sem derrubar o servidor, registrando aviso nos logs até que `supabase/schema.sql` seja executado.
- **Falha transitória de IA:** o orquestrador (`agents/orchestrator.js`) executa tentativas com backoff (`AGENT_MAX_RETRIES`), timeout (`AGENT_TIMEOUT_MS`) e bloqueio rígido de orçamento (`MAX_AGENT_AI_CALLS`).
- **Backups recomendados:** ativar backups diários do Supabase Postgres e política de retenção separada para áudios temporários (`.mp3`) e vídeos finais (`.mp4`).
