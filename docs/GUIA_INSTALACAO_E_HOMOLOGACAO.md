# Guia de Instalação e Homologação — MOTION STUDIO

## 1. Requisitos

- **Node.js** `>= 22.x`
- **npm** `>= 10.x`
- **FFmpeg** e **FFprobe** no `PATH`
- **Chromium / chrome-headless-shell** (instalado pelo Remotion ou via sistema no Docker)
- **Para renderização 3D 1080p:** mínimo recomendado **`2.048 MB RAM` por worker** (Render Free `512 MB` não é suficiente para 3D).

## 2. Variáveis de Ambiente (`.env.example`)

- Frontend (build Vite):
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLIC`
  - `VITE_VOICE_API_URL`
- Backend:
  - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (nunca expor no cliente)
  - `BYOK_VAULT_SECRET` (segredo forte para AES-256-GCM)
  - `REDIS_URL` (opcional; sem ela `distributedRateLimit.js` opera em memória local)
  - Chaves gratuitas opcionais de IA (fallback automático): Gemini / Groq / OpenRouter / `OLLAMA_URL`

## 3. Execução Local

```bash
npm install
npm test
npm run verify:build
```

## 4. Teste Real de Renderização MP4 (`E2E_RENDER=1`)

```bash
E2E_RENDER=1 REMOTION_BROWSER_EXECUTABLE=/caminho/para/chrome-headless-shell \
  node --test tests/render-e2e.test.js
```

## 5. Checklist de Homologação em Staging (antes de produção)

1. Aplicar `supabase/schema.sql` em um projeto **staging** isolado.
2. Configurar `BYOK_VAULT_SECRET` e variáveis Supabase/CORS no serviço staging (`render.staging.yaml`).
3. Instalar/validar provedor de TTS PT-BR (`piper` + modelo PT-BR ou `edge-tts`) no Dockerfile.
4. Configurar `REDIS_URL` (Redis/Valkey) ao subir `>= 2` workers.
5. Executar fluxo completo autenticado: cadastro → criação → roteiro/IA → edição → render MP4 → upload Storage → biblioteca → download Range.
6. Testar interface em dispositivos Android e iPhone físicos.
7. Executar teste de carga contínuo de 24h antes de anunciar capacidade comercial.
