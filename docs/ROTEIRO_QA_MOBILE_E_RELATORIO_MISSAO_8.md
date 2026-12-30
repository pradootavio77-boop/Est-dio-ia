# Missão 8 — Relatório Final e Roteiro de QA Mobile

## 1. Situação Inicial vs. Correções Aplicadas

| Problema | Situação inicial (`5ef5787`) | O que foi feito nesta rodada | Pendência externa restante |
|---|---|---|---|
| 1. Supabase, auth e persistência | `projectManager.js` isolado (não importado em `src/App.jsx`) | Criado `src/features/studio/ProjectVersionsPanel.jsx` e montado em `src/App.jsx` com isolamento por `userId`, salvar versão, duplicar, restaurar e diferenciação clara **Modo local** vs **Supabase autenticado** (sem MP4 em `localStorage`). | Aplicar `supabase/schema.sql` em staging real e validar auth/RLS/Storage ponta a ponta. |
| 2. Narração PT-BR e IA | Fallback Gemini/Groq/OpenRouter/Ollama e diagnóstico TTS prontos em código | Confirmado sem simulações enganosas (`GET /api/audio/diagnostico` reporta honestamente `piper`/`edge-tts` ausentes na VM). | Instalar `piper` + modelo PT-BR ou validar `edge-tts` e `ollama` na infraestrutura. |
| 3. Renderização, fila e capacidade | `distributedRateLimit.js` conectado a `/api/diagnostico`; `exportPresets.js` conectado a `ProductionQualityBar.jsx` | `E2E_RENDER=1` validado novamente com Chromium real (`chrome-headless-shell`). Não declarada capacidade de 50 vídeos/dia comprovada sem teste de carga 24h. | Provisionar `REDIS_URL`, `>= 2` workers com `>= 2.048 MB RAM` e executar teste contínuo de 24h. |
| 4. Fluxo completo, segurança e UX | Code-splitting, `ErrorBoundary`, headers HTTP e `wrangler.jsonc` ativos | Criado `tests/missao-8.test.js` e este roteiro de QA físico Android/iPhone. | Executar QA manual em aparelhos físicos Android e iPhone e validar login/Storage real em staging. |

## 2. Roteiro de QA Físico (Android & iPhone)

1. Abrir a URL de **staging** no Chrome (Android) e Safari (iPhone).
2. Validar tela de **Cadastro / Login / Logout** e recuperação após recarregar a aba.
3. Criar **Novo Projeto** → inserir ideia/roteiro → gerar cenas → revisar **Personagens**.
4. Abrir **Editor de Cenas**: alterar fala, duração, `Animal 3D`, `Veículo 3D`, `Clima 3D`, `Multidão 3D` e `Período do dia`.
5. Abrir **Projetos e Versões**: clicar em **Salvar versão**, **Duplicar projeto** e **Restaurar versão anterior**.
6. Conferir **Prévia** (toque, rolagem sem corte horizontal, contraste e carregamento dos chunks sob demanda).
7. Selecionar perfil (`720p` / `1080p` / `9:16` / `1:1` e FPS) → iniciar renderização → acompanhar progresso.
8. Validar reprodução, **Download MP4** e permanência em **Meus vídeos** após logout e novo login.
