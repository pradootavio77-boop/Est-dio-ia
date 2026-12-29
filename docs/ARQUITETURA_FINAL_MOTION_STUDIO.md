# Arquitetura Final — MOTION STUDIO (Ciclo 300)

## 1. Camadas do Sistema

- **Frontend (React + Vite/Rolldown + Remotion Player + Three.js):**
  - Entrada: `src/main.jsx` → `src/components/ErrorBoundary.jsx` → `src/AuthGate.jsx` → `src/App.jsx`.
  - Code-splitting (`vite.config.js`):
    - Vendors separados: `vendor-remotion`, `vendor-three`, `vendor-supabase`.
    - Módulos sob demanda (`React.lazy` + `Suspense`): `CharacterCreator.jsx`, `EditorCenas.jsx`, `AIConnections.jsx`, `AgentsPanel.jsx`.
  - Painéis de estúdio (`src/features/studio/`):
    - `TemplatesCatalogPanel.jsx`
    - `SeriesPlannerPanel.jsx`
    - `SmartStudioPanel.jsx`
    - `ProductionQualityBar.jsx`
    - `StudioDirectionPanel.jsx`
    - `MultitrackControlsBar.jsx`
  - Módulos puros (`src/modules/`): direção cinematográfica, mundos 3D, timeline, multipista, operações de editor (`proEditorOps.js`), áudio, legendas SRT/WebVTT, VFX (`postProcessing.js`, `transitions.js`), render segmentado, SaaS (`platformOps.js`) e auditoria de fluxo (`customerFlowAudit.js`).

- **Backend (Node.js ESM + Express + Remotion Renderer + FFmpeg):**
  - `server.js`: `28` rotas HTTP (orquestração, render, stream MP4, cotas, diagnóstico, auth/isolamento).
  - `server/routes/studioMetaRoutes.js`: `24` rotas HTTP (templates, séries, Smart Studio, regeneração seletiva, rigs, mundos, cinematografia, transições, cinema/avaliar, legendas/vtt, saúde operacional, mapa arquitetural, capacidade).
  - Total: **`52` rotas**, **`0` duplicadas**.
  - Serviços principais: `server/aiProviders.js`, `server/ttsService.js`, `server/sonicService.js`, `server/videoQualityAudit.js`, `server/quotaStore.js`, `server/capacityEvaluator.js`, `server/services/vault.js` (AES-256-GCM).
  - Middlewares de proteção: `server/middleware/rateLimit.js` e `server/middleware/distributedRateLimit.js` (interface Redis/Valkey com fallback honesto em memória).

- **Persistência (Supabase / PostgreSQL + Storage):**
  - Definida em `supabase/schema.sql`, incluindo RLS por usuário, Storage privado com verificação de dono e `public.uso_cotas_diarias` + RPC `incrementar_cota_diaria` restrita ao `service_role`.
  - Fallback local seguro em testes/dev quando credenciais Supabase não estão configuradas.

## 2. Segurança e Isolamento

- Verificação `401`/`403`/`404` em endpoints privados e stream MP4.
- Rate limiting por rota (`429` + `Retry-After`) e adaptador distribuído pronto para Redis/Valkey.
- Sanitização de URLs de mídia passadas ao Chromium (`127.0.0.1` / `data:` apenas).
- Sanitização de parâmetros em filtros FFmpeg (`chroma key` / `xfade`).
- Cofre BYOK criptografado com AES-256-GCM e mascaramento de chaves (`mascararChaveApi`).
- `ErrorBoundary` global para impedir telas brancas na interface React.
