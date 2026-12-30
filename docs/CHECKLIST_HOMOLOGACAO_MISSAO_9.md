# Checklist e Relatório de Homologação — Missão 9

- **Branch:** `motion-studio/evolucao`
- **Base verificada:** `8133548`
- **Status geral da homologação externa:** **PENDENTE DE INFRAESTRUTURA E CREDENCIAIS** (não declarada aprovada sem staging real).

## 1. Disponibilidade Real na VM (29–30/12/2026)

- **Disponíveis:** `node` (`v22.14.0`), `npm`, `ffmpeg`, `ffprobe`, `chrome-headless-shell` (Remotion). RAM total: `7.947 MB` (`7.065 MB` disponível).
- **Ausentes:** `piper`, `edge-tts`, `ollama`, `redis-server`, `valkey-server`.
- **Variáveis de ambiente (verificadas sem exibir valores):** todas as 11 ausentes (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC`, `BYOK_VAULT_SECRET`, `AI_ENCRYPTION`, `REDIS_URL`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `OLLAMA_BASE_URL`).

## 2. Verificações Reais Executadas Localmente

- **`supabase/schema.sql` (`19 KB`):** confirma bucket privado `videos-finais` (`public = false`, limite `2 GB`, `video/mp4`) e política RLS por dono `(storage.foldername(name))[1] = auth.uid()::text`. **Não executado em staging/produção.**
- **Smoke FFmpeg/FFprobe `720p` (`1280x720`, 30fps, 2s):** `h264`, `aac`, `44100 Hz`, `2` canais, `68 KB`.
- **Smoke FFmpeg/FFprobe `1080p` (`1920x1080`, 30fps, 2s):** `h264`, `aac`, `44100 Hz`, `2` canais, `88 KB`.
- **Render Remotion MP4 real (`E2E_RENDER=1`, no commit `8133548`):** `1/1` aprovado (`18.848 ms`; `23.903 ms` total).
- **Nota honesta:** esses smokes validam o pipeline local de codificação e render — **não** substituem staging Supabase real, TTS PT-BR real, nem teste de carga de 24h (meta de ~50 vídeos/dia não declarada comprovada).

## 3. O Que o Proprietário Precisa Configurar (fora do chat — nunca colar segredos aqui)

1. **Supabase Staging (isolado de produção):** criar projeto `estudio-ia-staging`, aplicar `supabase/schema.sql` no SQL Editor de **staging**, confirmar Auth (cadastro/login/logout) e bucket privado `videos-finais`.
2. **Render Staging (`render.staging.yaml`):** preencher `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC`, `VITE_VOICE_API_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_ENCRYPTION`, `BYOK_VAULT_SECRET`, `ALLOWED_ORIGINS`. Para renderização 3D 1080p, usar workers com `>= 2.048 MB RAM` (Free `512 MB` não é suficiente para 3D).
3. **Cloudflare Workers / Vercel:** configurar as Build Variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC` e `VITE_VOICE_API_URL` no painel.
4. **Redis/Valkey (`REDIS_URL`):** provisionar ao escalar para `>= 2` workers (ativa `modo: 'redis'` em `distributedRateLimit.js`).
5. **IA & TTS PT-BR:** adicionar chaves gratuitas (`GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`) ou `OLLAMA_BASE_URL`, e instalar `piper` + modelo PT-BR ou `edge-tts` na imagem Docker.
6. **Validação final em staging:** executar o fluxo completo (Cadastro → Login → Projeto → Roteiro → Cenas → Personagens → Edição → Narração → Prévia → MP4 → Download → Meus vídeos → Logout/Login) com **dois usuários diferentes** confirmando isolamento total, seguido de QA físico em Android e iPhone e teste de carga de 24h.
