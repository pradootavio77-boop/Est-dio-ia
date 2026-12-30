# Matriz de Funcionalidades e Testes — MOTION STUDIO

| Módulo / Funcionalidade | Arquivo principal | Suíte de teste | Status |
|---|---|---|---|
| Orquestração de agentes IA & fallback gratuito | `server/aiProviders.js`, `server/teamCoordinator.js` | `tests/agents-http.test.js`, `tests/ai-providers-fallback.test.js` | Testado (local/mock) |
| Smart Studio, regeneração seletiva, storyboard | `src/modules/studio/smartStudioEngine.js` | `tests/smart-studio-cycle-3.test.js`, `tests/cycles-9-20.test.js` | Testado |
| Rigs 2D/3D com olhar/micro-sacadas e squash/stretch | `src/Character2DRig.jsx`, `src/Character3DPreview.jsx`, `src/modules/animation/actingEngine.js` | `tests/animation-engine-etapa1.test.js`, `tests/super-missao-etapas-5-7.test.js` | Testado + E2E render |
| Animais, veículos, clima, multidão e dia/noite 3D | `src/Scene3DStage.jsx`, `src/modules/animation/extendedKinematics.js` | `tests/animation-engine-etapa1.test.js`, `tests/super-missao-etapas-5-7.test.js` | Testado + E2E render |
| Diretor de atuação com IA & continuidade | `src/modules/direction/aiActingDirector.js` | `tests/ai-acting-director.test.js` | Testado |
| Perfis de exportação (`720p`/`1080p`/FPS) | `src/modules/render/exportPresets.js` | `tests/export-and-projects.test.js` | Testado |
| Gerenciador de projetos isolado por usuário | `src/modules/library/projectManager.js` | `tests/export-and-projects.test.js` | Testado |
| Segurança HTTP, BYOK, rate limit & Wrangler | `server.js`, `server/services/vault.js`, `wrangler.jsonc` | `tests/security-cycle-1.test.js`, `tests/security-cycle-8.test.js`, `tests/hardening-pr7.test.js` | Testado |
| Rate limit distribuído Redis/Valkey | `server/middleware/distributedRateLimit.js` | `tests/cycles-151-300.test.js` | Testado (fallback memória + fake Redis) |
| Renderização MP4 real + Storage + Range | `server/render-service.js`, `src/VideoComposition.jsx` | `tests/render-e2e.test.js` (`E2E_RENDER=1`) | Aprovado |
| Áudio/TTS PT-BR (`piper` / `edge-tts`) | `server/ttsService.js` | `tests/audio-cycle-4.test.js` | Depende de binário externo |
| Persistência Supabase/RLS/Storage real | `supabase/schema.sql`, `server/quotaStore.js` | Mock em `tests/security-cycle-1.test.js` | Depende de staging real |
