# ETAPA 1 — Auditoria e Arquitetura (MOTION STUDIO)

**Branch:** `motion-studio/evolucao`  
**Base auditada:** commit `a70287a` (backup local: tag `backup-pre-expansao-a70287a`)  
**Total de arquivos analisados (`src`, `server`, `agents`, `supabase`, `docs`, `tests`):** `176` arquivos.  
**Restrição:** nenhum push, merge, deploy, SQL em produção ou gasto externo.

---

## 1. Inventário real do que JÁ EXISTE (preservar e evoluir, nunca duplicar)

| Área | Arquivos principais existentes | Status real |
|---|---|---|
| **Personagens 2D/3D** | `src/CharacterCreator.jsx`, `src/Character2DRig.jsx`, `src/Character3DPreview.jsx`, `src/characterSchema.js`, `src/modules/characters/presets.js`, `src/modules/characters/glbRigLoader.js`, `src/modules/characters/animalsCatalog.js`, `src/modules/characters/characterRigSpec.js` | Base completa + presets de idades, 6 profissões, 5 fantasias, botão **Duplicar**, carregador `.glb` Three.js (MIT) e 11 animais. **Falta:** `.glb` reais em `public/models/`. |
| **Cenários, Objetos e VFX** | `src/modules/worlds/detailedScenes.js`, `src/modules/worlds/worldLibrary.js`, `src/modules/worlds/worldBuilder.js`, `src/modules/worlds/objectsCatalog.js`, `src/SceneProps.jsx`, `src/Scene3DStage.jsx`, `src/modules/vfx/postProcessing.js`, `src/modules/vfx/transitions.js` | 27 cenários com Dia/Noite, 17 objetos/veículos, 26 efeitos por código e 5 transições FFmpeg (`xfade`). |
| **Animação 2D/3D** | `src/modules/animation/actingEngine.js`, `src/modules/animation/extendedKinematics.js`, `src/modules/animation/motionEngine.js` | 15 emoções (com `sono`), 32 ações no catálogo, física simples, ciclo animal/veículo e distribuição de multidão. **Falta:** animações esqueletais reais para todas as ações no rig 2D/3D. |
| **Direção & Continuidade** | `src/modules/direction/aiActingDirector.js`, `src/modules/direction/cinematography.js`, `src/modules/direction/directorEngine.js`, `src/modules/quality/continuityChecker.js`, `src/modules/quality/animationSceneEvaluator.js` | Diretor virtual, lentes/câmeras e checador de continuidade já integrados e testados. |
| **Editor & Projetos** | `src/EditorCenas.jsx`, `src/modules/editor/timelineEngine.js`, `src/modules/editor/multitrackState.js`, `src/modules/editor/proEditorOps.js`, `src/modules/library/projectManager.js`, `src/modules/library/autoSave.js`, `src/features/studio/ProjectVersionsPanel.jsx` | Edição de falas, cenários, dia/noite, câmera, arco emocional, efeitos, animal, objeto, autosave e versionamento isolado por usuário. **Falta:** drag-and-drop visual e busca com miniatura. |
| **Áudio & TTS** | `src/modules/audio/audioMixer.js`, `src/modules/audio/audioTracks.js`, `src/modules/audio/sfxAndMusicCatalog.js`, `server/ttsService.js`, `server/sonicService.js` | Mixer com ducking, presets de emoção, fallback EdgeTTS → Piper → upload e catálogo procedural sem direitos autorais. **Falta:** síntese real de música/SFX no MP4 e vozes extras testadas em nuvem. |
| **Equipe de 12 Agentes** | `agents/registry.js`, `agents/orchestrator.js`, `agents/subtitles.js`, `server/teamCoordinator.js`, `server/aiProviders.js`, `src/AgentsPanel.jsx` | 12 agentes reais com fallback gratuito (Gemini → Groq → OpenRouter → Ollama → local) e cofre BYOK (`server/services/vault.js`). |
| **Render & Exportação** | `render-service.js`, `server/renderPersistence.js`, `server/quotaStore.js`, `src/modules/render/browserExport.js`, `src/modules/render/exportPresets.js`, `src/features/studio/ProductionQualityBar.jsx`, `src/VideoComposition.jsx` | Fila assíncrona com claim/fencing, cota debitada só após conclusão, perfis `9:16` / `16:9` / `1:1` (720p/1080p), WebM gratuito e capa PNG no navegador. |
| **Segurança & Banco** | `supabase/schema.sql`, `server.js`, `server/middleware/rateLimit.js`, `server/middleware/distributedRateLimit.js`, `src/components/ErrorBoundary.jsx` | **Zero** vazamento de `SERVICE_ROLE` em `src/`. RLS habilitada nas 7 tabelas do `schema.sql`. Headers de segurança e `x-powered-by` desabilitado. |

---

## 2. Problemas reais e lacunas identificadas (sem maquiar)

1. **Supabase em produção/staging:** as 7 tabelas ainda precisam ser criadas no banco real do usuário com a migração idempotente (Parte 1 e Parte 2); o bucket `videos-finais` já existe (`public = false`).
2. **Backend Node/FFmpeg não publicado:** sem `VITE_VOICE_API_URL` apontando para o backend publicado, a tela **Equipe IA** na Vercel recebe HTML do rewrite SPA (`vercel.json`).
3. **Modelos `.glb` externos ausentes:** `public/models/` não contém `.glb` reais (apenas o carregador real `glbRigLoader.js` e a lista CC0 em `docs/MODELOS_GLB_CC0.md`).
4. **Chunks grandes no build Vite:** `npm run verify:build` emite aviso de chunk > 500 kB (`total JS 3506024 bytes em 12 chunks`).
5. **Testes físicos e E2E:** não há navegador real/celular conectado nem `E2E_RENDER=1` neste ambiente.
6. **Delta menor de retry:** `render_jobs.proxima_tentativa_em` existe no SQL, mas `render-service.js` faz backoff em memória.

---

## 3. Riscos mapeados antes das próximas etapas
- **Risco de regressão:** alterar `VideoComposition.jsx` ou `EditorCenas.jsx` sem rodar os 171 testes pode quebrar compatibilidade com os testes dos Ciclos 9–50 e Missões 8–9.
- **Risco de segurança:** nunca mover chaves (`SUPABASE_SERVICE_ROLE_KEY`, `AI_ENCRYPTION`) para `VITE_*` ou frontend.
- **Risco de memória em render 3D:** manter `RENDER_CONCURRENCY=1` até medir RAM/CPU reais no servidor publicado.
- **Risco de licença:** não adicionar nenhum `.glb`, áudio ou fonte sem licença livre (CC0 / MIT / própria).

---

## 4. Plano de execução (Etapas 2 a 10)
- **ETAPA 2 — Personagens e personalização** (criaturas fantásticas + biblioteca filtrável + persistência de identidade visual entre cenas).
- **ETAPA 3 — Cenários, objetos e animais** (weather/iluminação avançada + filtro/busca no catálogo).
- **ETAPA 4 — Animação 2D e 3D** (keyframes reutilizáveis e transições suaves entre ações).
- **ETAPA 5 — Direção cinematográfica e continuidade** (auditoria automática antes do render).
- **ETAPA 6 — Editor profissional** (reordenação/duplicação com confirmação e UX mobile).
- **ETAPA 7 — Áudio e sincronização labial** (velocidade/volume por cena e dublagem multilíngue).
- **ETAPA 8 — Equipe de agentes** (validação de coordenação dos 12 agentes + Gemini/OpenRouter/BYOK).
- **ETAPA 9 — Renderização e exportação** (otimização de memória, validação de codecs e retomada).
- **ETAPA 10 — Testes, otimização e documentação** (code-splitting dos chunks, testes completos e docs finais).
