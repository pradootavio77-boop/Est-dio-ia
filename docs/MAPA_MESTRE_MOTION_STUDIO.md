# Mapa Mestre — MOTION STUDIO

**Branch ativa:** `motion-studio/evolucao`  
**Arquitetura:** React + Vite + Remotion (2D/3D WebGL `swangle`) + Express + Supabase (RLS/Storage) + FFmpeg.

## Mapa dos 30 Departamentos
Fonte executável e testada: `server/teamCoordinator.js` (`GET /api/departamentos`, **0 conflitos de arquivo**).

| Grupo | Departamentos | Estado real |
|---|---|---|
| Personagens e Animação | 1 (Modelagem), 2 (Rigging), 3 (Animação Facial) | Ativos em `src/modules/characters/presets.js`, `src/modules/animation/motionEngine.js`, `src/Character2DRig.jsx` |
| Cenários, Luz e Direção | 4 (Cenários), 5 (Materiais/Luz), 6 (Direção), 7 (Roteiro) | Ativos em `worldBuilder.js`, `Scene3DStage.jsx`, `directorEngine.js`, `storyEngine.js` |
| Imagem, Áudio e Vídeo IA | 8 (Imagens/Referências), 9 (Vídeo IA), 10 (Vozes), 11 (Música/SFX) | 8 e 11 ativos; 9 e 10 `parcial_externo` (fallback gratuito / sem simulação falsa) |
| Edição, VFX e Render | 12 (Editor), 13 (VFX), 14 (Pós), 15 (Render), 16 (Produção Virtual) | Ativos com undo/redo, gradação de cor, partículas, 0 quadros pretos e segmentação |
| Projetos e Templates | 18 (Biblioteca), 19 (Projetos), 20 (Templates), 21 (Séries), 22 (Legendas) | Ativos com catálogo pesquisável, autosave isolado, templates 1-clique, séries e SRT |
| Futuros / Externos | 17 (Motion Capture), 23 (Tradução), 24 (Colaboração), 25 (Marketplace) | Contratos explícitos em `externalContracts.js` (`disponivel: false`) |
| Plataforma e Qualidade | 26 (APIs), 27 (Segurança), 28 (Infra), 29 (Admin SaaS), 30 (Qualidade) | Ativos em `apiUtils.js`, `mediaPolicy.js`, `queuePolicy.js`, `diagnostics.js`, `continuityChecker.js` |

## Rotas principais adicionadas na evolução
- `GET /api/equipes` (12 equipes originais) e `GET /api/departamentos` (30 departamentos)
- `GET /api/diagnostico` (saúde sem segredos, `cobrancaAtiva: false`)
- `POST /api/direcao/planejar` (direção virtual + cenários + segmentação local)
- `POST /api/qualidade/auditar` (auditoria de continuidade e ritmo local)
- `GET /api/templates`, `GET /api/recursos?q=...`, `GET /api/contratos-externos`
