# Backlog Técnico — MOTION STUDIO

## Concluído localmente (`motion-studio/evolucao`, commits `22aa13e` → `c21581c` + Ciclo 21)
- [x] Render 2D/3D WebGL (`gl: 'swangle'`), formatos `16:9`/`9:16`/`1:1`, 13 `TIPOS_VIDEO` e correção de micro-blackouts em transições 2D→3D.
- [x] Fallback de IA gratuita (`server/aiProviders.js`) e fallback de TTS (`server/ttsService.js`) sem voz simulada.
- [x] Fila justa, cotas diárias HTTP `429` (`server/queuePolicy.js`) e `render.staging.yaml` isolado.
- [x] Coordenador expandido para 30 departamentos sem conflitos (`server/teamCoordinator.js`).
- [x] Módulos integrados: presets PBR, biomecânica 3D, `worldBuilder`, `promptBuilder`, `referenceValidator`, `directorEngine`, `audioMixer` (ducking), `timelineEngine` (undo/redo), `postProcessing`, `segmentPlanner`, `autoSave`, `continuityChecker`, `subtitleEngine` (SRT offline), `seriesPlanner`, `templateCatalog`, `assetCatalog`, `externalContracts` e `diagnostics`.
- [x] Split de `three` em chunk cacheável `vendor-three` (`vite.config.js`): bundle principal reduzido de `1.799.422` para `1.248.187 bytes` (**−30,6%**).

## Pendente (exige ação externa ou autorização explícita)
- [ ] **P0 (externo):** push da branch `motion-studio/evolucao` e revisão do Draft PR #7.
- [ ] **P1 (externo):** criar staging gratuito (Supabase `estudio-ia-staging`, Render `estudio-ia-staging`, variáveis `VITE_*` Preview na Vercel).
- [ ] **P2 (externo):** validar EdgeTTS PT-BR em rede onde não retorne `502`, ou instalar `piper` em container.
- [ ] **P3 (escala):** persistir `cotaRenderDiaria` no Supabase para suportar múltiplos workers.
- [ ] **P4 (contratos em `externalContracts.js`):** vídeo IA externo, motion capture (BVH/webcam), tradução/dublagem multilíngue, colaboração em tempo real e marketplace.
