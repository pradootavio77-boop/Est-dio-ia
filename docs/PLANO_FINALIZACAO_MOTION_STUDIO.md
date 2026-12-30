# Plano de Finalização — MOTION STUDIO (pós-`8c34806`)

## 1. Etapas Locais Executadas Nesta Rodada

- **Etapa A (Auditoria):** criação de `AUDITORIA_COMPLETA_MOTION_STUDIO.md`, `PLANO_FINALIZACAO_MOTION_STUDIO.md` e `MATRIZ_FUNCIONALIDADES_E_TESTES.md`.
- **Etapa B (Inteligência de Produção — Parte C):** `src/modules/direction/aiActingDirector.js` (orador/ouvinte, olhar, emoção, gesto coerente com a fala, corte de câmera e memória de continuidade por projeto) + `tests/ai-acting-director.test.js`.
- **Etapa C (Exportação & Projetos — Partes E/F):** `src/modules/render/exportPresets.js` (perfis `720p`/`1080p`/FPS configurável/`16:9`/`9:16`/`1:1` e limiares ffprobe) + `src/modules/library/projectManager.js` (CRUD isolado por usuário, duplicação, versões e recuperação sem MP4 em localStorage) + `tests/export-and-projects.test.js`.
- **Etapa D (Validação & Pacote):** `git diff --check`, `npm test`, `npm run verify:build`, `E2E_RENDER=1`, varredura de segredos, commit local e bundle `.zip` verificável.

## 2. Etapas Externas Restantes (dependem de infraestrutura/credenciais)

1. **Staging real (P0):** aplicar `supabase/schema.sql` em projeto staging isolado, preencher `BYOK_VAULT_SECRET` / `AI_ENCRYPTION` e validar auth/RLS/Storage ponta a ponta.
2. **TTS PT-BR (P0):** instalar `piper` + modelo PT-BR ou validar `edge-tts` na imagem Docker.
3. **Escala & Capacidade (P1):** provisionar no mínimo `2` workers com `>= 2.048 MB RAM`, conectar `REDIS_URL` ao `distributedRateLimit.js` e rodar teste de carga contínuo de 24h (não declarar 50 vídeos/dia comprovados antes desse teste).
4. **QA Mobile Físico (P1):** validar toque, áudio, player e download em aparelhos Android e iPhone reais.
5. **Publicação (P2):** push manual para `origin/motion-studio/evolucao` e validação nos painéis Cloudflare/Vercel/Render (sem deploy ou merge automático).

## 3. Critérios Objetivos de Conclusão

- Zero falhas em `npm test`, `npm run verify:build` e `E2E_RENDER=1`.
- Nenhum segredo real exposto em código ou bundle.
- Nenhuma funcionalidade simulada apresentada como pronta.
