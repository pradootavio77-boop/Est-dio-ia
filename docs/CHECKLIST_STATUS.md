# Estúdio IA — Auditoria do Checklist (evidências reais)

Legenda fiel à regra de conferência do checklist original:
- `☑` **Concluído e verificado** (código revisado + teste real executado)
- `◐` **Parcial ou precisa testar em ambiente publicado / com credenciais reais**
- `☐` **Não iniciado / pendente**

Branch desta revisão: `etapa-5/agentes-infra-fila-ollama` (derivada de `main` `87a4325`, **sem** merge automático da PR #3 e **sem** merge desta branch).

---

## 1. Visão do produto
- `◐` Criar vídeos de diferentes estilos (2D, 3D, realista, documentário, publicidade, educativo, histórias e redes sociais) — estilos e gêneros (`Documentário`, `Publicidade`, `Educativo`) adicionados ao seletor/orquestrador; geração visual realista/3D profissional completa depende de motores externos de vídeo/imagem.
- `◐` Aceitar vídeos curtos, médios e longos respeitando a capacidade real — limite técnico de `1800s` (30 min) e fila assíncrona implementados; vídeos longos ainda precisam ser validados em servidor com RAM adequada.
- `☑` Permitir revisar e editar o resultado antes de exportar (`EditorCenas.jsx` + aba `Prévia do vídeo`).
- `◐` Interface simples em português, utilizável no celular e computador — UI 100% em português e responsiva, mas falta validação manual no site publicado em celular/desktop.
- `☑` Exibir com transparência provedores, capacidades, custos, cotas e limites (`AIConnections.jsx`, `AgentsPanel.jsx`, `/api/ia/provedores`).
- `☑` Não prometer uso literalmente infinito antes de comprovar infraestrutura (`docs/ARQUITETURA_E_DEPLOY.md` + alertas explícitos).

## 2. Fluxo automático de criação
- `☑` Cliente envia ideia ou roteiro (`src/App.jsx`, `src/AgentsPanel.jsx`).
- `◐` IA interpreta história e identifica estilo/público/formato — roteiro/gênero/cenas estruturados; falta teste com chave real de IA em produção.
- `☑` Roteiro organizado e dividido em cenas (via IA em `/api/organizar-roteiro` ou divisor local em `agents/orchestrator.js`).
- `☑` Storyboard e direção de cada cena (`Cinema` em `agents/orchestrator.js`).
- `◐` Define personagens e mantém identidades visuais — `Avatar` mapeia consistência; imagem real no vídeo e prévia 3D estão na **PR #3 (OPEN, não integrada)**.
- `◐` Cria ou seleciona cenários — `Mundo` gera paleta/diretriz de cenário e editor permite upload de imagem; geração automática de imagens de cenário por IA ainda pendente.
- `☑` Define ações, movimentos e enquadramentos de câmera (`Motion` + `EditorCenas.jsx` + `VideoComposition.jsx`).
- `◐` Gera imagens e/ou clipes de vídeo — imagem de personagem via Gemini existe; geração de clipes de vídeo por IA ainda não integrada.
- `◐` Produz diálogos, narração e vozes — EdgeTTS (`pt-BR-FranciscaNeural`, `pt-BR-AntonioNeural`) implementado; precisa de teste real no servidor publicado.
- `◐` Adiciona música, efeitos sonoros e legendas — **legendas reais SRT/VTT implementadas e testadas** (`agents/subtitles.js` + `/api/legendas`); música/SFX possuem planejamento (`Sonic`), sem síntese de áudio externa ainda.
- `☑` Monta cenas na ordem correta e permite reordenar (`EditorCenas.jsx` + `Editor`).
- `◐` Prévia, edição, aprovação, renderização MP4 e biblioteca — prévia Remotion Player e biblioteca IndexedDB existem; exportação MP4 ponta a ponta no ambiente publicado ainda precisa ser confirmada.

## 3. Equipe dos 12 agentes
- `☑` Atlas — coordenador central (`agents/registry.js` + `agents/orchestrator.js`).
- `☑` Script — roteiros, diálogos e estrutura narrativa (`ativo_hibrido`).
- `☑` Cinema — direção cinematográfica e storyboard (`ativo_hibrido`).
- `◐` Avatar — consistência dos personagens: funciona com regras locais (`ativo_local`); **não chama IA**.
- `◐` Mundo — cenários e ambientes: funciona com regras locais (`ativo_local`); **não chama IA**.
- `◐` Vision — identidade visual e prompts: funciona com regras locais (`ativo_local`); **não chama IA**.
- `☑` Voice — preparação de trechos TTS e estimativa de duração (`ativo_local`).
- `◐` Sonic — música e efeitos sonoros (`parcial_planejamento`: sugere trilha e cues de SFX, mas **não** sintetiza música externa ainda).
- `☑` Motion — animações, ações e movimentos de câmera (`ativo_local`).
- `☑` Editor — montagem, timeline e consolidação (`ativo_local`).
- `☑` Legenda — SRT/VTT sincronizado e checagem de acessibilidade CPS (`ativo_local`).
- `☑` Guardião — auditoria estrutural, erros, avisos e nota (`ativo_local`).
- `◐` Agentes rodam em ondas e trocam resultados (testado em `tests/agentes.test.mjs`), mas só Script e Cinema podem chamar IA; os outros 10 são regras locais. Pelo app, só o Script chama IA (a tela não envia `enriquecerComIA`).
- `☑` Histórico, registro de erros, tentativas (`retry`), timeout e controle de limites (`MAX_AGENT_AI_CALLS`) testados em Node.

## 4. Personagens, cenários e animação
- `◐` Criar personagens 2D/3D, personalizar e salvar — base existe em `main`; ficha avançada de consistência e prévia 3D Three.js estão na **PR #3 (OPEN)**.
- `☐` Interação avançada entre personagens/objetos, animação corporal profissional, expressões faciais avançadas e sincronização labial real por fonema — ainda não implementados além do SVG/animações básicas.
- `☑` Movimentos de câmera (`zoom_in`, `zoom_out`, `pan_esquerda`, `pan_direita`, `estatico`) e transições (`fade`, `corte`, `zoom`) adicionados ao `VideoComposition.jsx`.
- `☐` Teste visual em várias cenas no site publicado.

## 5. Editor de vídeo
- `☑` Editar roteiro/falas, trocar imagem da cena, alterar duração, reordenar cenas e editar câmera/transição/legenda personalizada/nota de áudio (`src/EditorCenas.jsx`).
- `◐` Controlar narração, música e efeitos — narração regenerável e notas de áudio adicionadas; mixagem real de faixa musical/SFX ainda pendente.
- `☑` Exportar legendas SRT/VTT (`AgentsPanel.jsx` e botão na `Prévia do vídeo`).
- `◐` Gerar nova prévia e exportar MP4 final — fluxo pronto; precisa teste no site publicado.

## 6. Inteligência artificial e Ollama
- `☑` Catálogo modular com capacidades reais (`server/aiProviders.js`: Gemini, OpenRouter, Anthropic, OpenAI, Groq, Mistral, DeepSeek, xAI e agora **Ollama**).
- `☑` Suporte opcional a **Ollama** (`OLLAMA_BASE_URL`, `OLLAMA_DEFAULT_MODEL`) sem exigir chave do cliente quando configurado no servidor, e declarando explicitamente `imagem: false, video: false`.
- `☑` Proteção de credenciais: nenhuma chave exposta no frontend/repositório; chaves dos clientes criptografadas com AES-256-GCM no servidor.
- `☐` Testar Ollama contra um servidor Ollama real com modelo Qwen instalado (este ambiente não possui Ollama em execução).

## 7. Infraestrutura, banco e segurança
- `☑` `supabase/schema.sql` criado (idempotente, com RLS estrita para `personagens`, `projetos`, `ai_connections`, `agent_runs`, `render_jobs` e `videos_finais`).
- `☐` Executar `supabase/schema.sql` manualmente no painel do Supabase de produção e validar.
- `☑` Recuperação de senha e redefinição adicionadas em `src/AuthGate.jsx`.
- `☑` Isolamento de cache `localStorage` corrigido por `userId` em `src/CloudApp.jsx` e `src/App.jsx` (elimina vazamento entre contas no mesmo navegador).
- `☑` Filtro PostgREST `in(...)` corrigido com aspas em `src/cloudStorage.js`.
- `☑` `render.yaml` e `.env.example` atualizados com todas as variáveis necessárias (`sync: false` para segredos) e `REQUIRE_AUTH_MEDIA=true`.
- `☐` Validar deploy publicado no Render (considerar upgrade do `plan: free`) e na Vercel.

## 8. Renderização, biblioteca e armazenamento
- `◐` Fila assíncrona com progresso, limite e cancelamento real no tempo limite — testada com dublê do Remotion; falta renderização real.
- `◐` Fila retomada após reinício (`server/jobStore.js`, máx. 2 tentativas) — testada matando o processo. **Não sobrevive** a novo deploy ou recriação da instância em disco efêmero (Render free).
- `☑` Retenção separada para áudios temporários (`.mp3`, 2h) e vídeos finais (`.mp4`, 7 dias) em `server.js`.
- `☑` Biblioteca local (`videoStorage.js`/IndexedDB) lista, abre, baixa, renomeia e exclui vídeos finais.
- `◐` Persistência de vídeos após reinício do servidor — tabela `videos_finais` criada no SQL e documentação do bucket `videos-finais` pronta; upload automático para Supabase Storage/volume persistente ainda não ligado no backend.
- `☐` Testar renderização MP4 ponta a ponta, arquivos grandes e vídeos longos no ambiente publicado.

## 9. Escala e experiência ilimitada
- `☑` Métricas reais de tempo, RAM (`rssMb`/`heapUsedMb`), uptime e fila expostas (`GET /api/render/metricas` e `render_jobs.metricas`).
- `☐` Teste de carga multiusuário e validação da meta de 50 vídeos curtos/dia (requer servidor publicado com recursos adequados).

## 10. Testes e lançamento
- `◐` Build do frontend: passou na revisão anterior; nesta revisão só foi possível checar sintaxe e imports com esbuild (sem acesso ao npm).
- `☑` Sintaxe de todos os arquivos JS de backend verificada (`node --check`).
- `☑` Backend inicia e endpoints principais respondem em teste local HTTP (`/api/status`, `/api/agentes`, `/api/agentes/plano`, `/api/legendas`, `/api/render/metricas`, `/api/ia/provedores`, bloqueio sem auth em `/api/agentes/executar` e `/api/render/jobs`).
- `☑` `npm test` (10 testes: fila/reinício, tempo limite, regras de mídia, agentes) executado em Node 22 com Remotion substituído por dublê.
- `☐` Testes reais com Supabase, provedores de IA com chaves válidas, renderização MP4 real com FFmpeg/Chromium, biblioteca pós-reinício, carga e validação no celular/computador publicados.

## 11. Estado conhecido antes da próxima revisão
- `☑` PR #1 e PR #2 confirmadas como **MERGED** em `main`.
- `☑` PR #3 (`etapa-4/personagens-consistencia-3d`) continua **OPEN** e **não** foi considerada integrada nem modificada.
- `☑` `supabase/schema.sql`, `agents/registry.js`, `agents/orchestrator.js` e `render.yaml` corrigido agora existem nesta branch para revisão.
- `☑` Nenhum merge automático, nenhuma branch apagada e nenhum trabalho sobrescrito.

## 12. Acompanhamento do Antigravity
- `☑` Branch informada (`etapa-5/agentes-infra-fila-ollama`).
- `☑` Commits enviados e PR aberta para revisão (sem auto-merge).
- `☑` Arquivos criados/alterados listados, comandos/resultados reais informados e pendências documentadas honestamente.

## 13. Revisão de 2026-12-27 — branch `correcoes/fila-seguranca-biblioteca` (base: PR #4)

Corrigido:
- `☑` "Meus vídeos" separado por conta (testado em Chromium). Vídeos antigos, sem dono, seguem visíveis a todas as contas do mesmo aparelho.
- `◐` Renderização no servidor só aceita mídia `data:` ou arquivos do próprio `/videos`; cores só em hexadecimal (testado sem renderização real).
- `◐` Ordem das atualizações do job no banco preservada (testado sem Supabase real).
- `☑` Temporizador dos agentes que não era encerrado (suíte caiu de 90 s para menos de 1 s).

Pendente:
- `☐` Fila durável no Supabase (precisa de coluna nova e SQL em produção, com autorização).
- `☐` MP4 final permanente por usuário no Supabase Storage.
- `☐` `/videos` ainda é público para quem tiver o endereço do arquivo.
- `☐` Fixar versões (`latest` em vite/react/three) e gerar `package-lock.json`.
- `☐` Música e efeitos reais, motores de imagem/vídeo, sincronização labial.
- `☐` Teste no celular e no computador com o site publicado.
- Ollama: a PR #4 já o inclui; decidir se deve ser desativado.
