# Status do Projeto — Estúdio IA

Atualizado em: 2026-12-28

Branch de trabalho: `integracao/estudio-ia` (criada a partir de `origin/main`, commit `7d52e49`).
Nenhum push, deploy, merge de PR, SQL ou alteração em produção foi executado nesta etapa.

---

## 1. Resumo executivo

- **Integração de branches:** `origin/main` (PR #5, `Opradodigital`) + `audit-pr4` (`0248543` até `61321a6`, incluindo `a812be2` e `61321a6`) + PR #3 (`c0b2624`, personagens 3D e consistência) reunidos em `integracao/estudio-ia`.
- **Renderização MP4 real:** validada neste ambiente após instalar FFmpeg/ffprobe 8.1.4 e obter um Chromium local funcional. Um render real de 2 s gerou MP4 H.264 1920x1080/30 fps com AAC, confirmado por `ffprobe`. `render-service.js` agora aceita `REMOTION_BROWSER_EXECUTABLE` e o Dockerfile usa o Chromium instalado na imagem.
- **Teste E2E real do backend:** `tests/render-e2e.test.js` sobe `server.js` de verdade contra um Supabase falso em memória (auth, REST, RPCs de fila e Storage) e cobre login, isolamento entre dois usuários, política de mídia, os 12 agentes, fila, render MP4 real, upload ao Storage, biblioteca, reprodução com `Range`, URL legada e recuperação de job após reinício. Passou 1/1 em 98,6 s.
- **Correções desta etapa:** limpeza de áudio temporário em falha de voz; editor de cenas (limite de duração, alinhamento de durações ao mover/excluir/adicionar, padrões de nova cena, ids únicos); biblioteca (deduplicação local x nuvem por `renderJobId`, nomes de download seguros, revogação de URLs `blob:`, estado “Abrindo...”); agentes (IA real para Avatar, Mundo, Cinema e Vision; saídas alinhadas ao registro; limite de chamadas respeitado); seletor de estilo visual no projeto.
- **Comunicação frontend ↔ backend endurecida:** novo `src/apiUtils.js` centraliza leitura de JSON, mensagens de erro por status HTTP e validação de `content-type` de áudio/vídeo. Requisições de roteiro, voz, render, legendas, biblioteca, personagens, agentes e conexões de IA agora mostram mensagem clara quando o servidor devolve HTML (ex.: fallback da SPA na Vercel sem `VITE_VOICE_API_URL`) ou formato inesperado, em vez de erro genérico.
- **Auditoria dos 12 agentes:** 11 executam tarefas reais (4 híbridos com IA opcional + Script já híbrido = 5 híbridos; 6 locais), e **Sonic** é o único ainda **parcial**: apenas planeja trilha/cues de SFX, sem síntese externa de música/SFX, como o próprio registro e a interface informam.
- **Testes automatizados:** `npm test` com 42 testes (41 passando + 1 E2E ignorado sem variáveis); com `E2E_RENDER=1` e Chromium configurado, o E2E real passa e fecha 42/42. `npm run verify:build` e `node --check` passam.

Estimativa honesta de conclusão:
- **Código/integração local:** ~85%.
- **Validado ponta a ponta em ambiente real (produção/staging com credenciais):** ~25–30% — o render MP4 real e o fluxo E2E com Supabase simulado estão comprovados; a auditoria de 2026-12-28 mostrou que o deploy público ainda roda a `main` v2.0.0 (não a branch) e que login/RLS/Storage/render reais da branch seguem sem validação.
- **Auditoria real (2026-12-28, somente leitura):** Render ativo em `opradodigital.onrender.com` com `/api/status` `versao: 2.0.0`; Vercel principal `est-dio-ia-green.vercel.app` com bundle antigo apontando para o Render; Supabase Auth `v2.200.0` público e saudável; RLS/anon bloqueia leitura das tabelas; rotas novas da fila/agentes/biblioteca ainda não existem no deploy. Detalhes e matriz de autorizações em [`docs/AUDITORIA_INTEGRACAO_REAL_2026-12-28.md`](docs/AUDITORIA_INTEGRACAO_REAL_2026-12-28.md).

---

## 2. Commits e branches

### Estado de partida (auditoria)
- `origin/main`: `7d52e49` (PR #5 integrada, `render.yaml` com `name: Opradodigital`).
- `audit-pr4`: `61321a6` (8 commits à frente da `origin/main`: `0248543`, `502e6ce`, `4bb2d77`, `2db34c7`, `d3e6d1d`, `a33db02`, `a812be2`, `61321a6`).
- `origin/etapa-4/personagens-consistencia-3d` (PR #3, OPEN): `c0b2624`.
- `origin/etapa-5/agentes-infra-fila-ollama` (PR #4, OPEN): `0248543` — já ancestral de `audit-pr4`.
- `origin/correcoes/fila-seguranca-biblioteca` (Claude): `64394d3` — referência para portar `mediaPolicy.js` e cancelamento real; não foi mergeada.
- `origin/ajuste/render-yaml-nome-servico` (PR #5): `b428ff5` — já contida em `origin/main`.

### Commits da branch de integração
- `900f5bf` — `Integra audit-pr4 na branch de integracao` (merge de `audit-pr4` em `origin/main`; preserva `a812be2`/`61321a6` e mantém `Opradodigital` no `render.yaml`).
- `8c5278c` — `Integra PR #3 (personagens 3D e consistencia) na branch de integracao` (sem conflitos textuais).
- `2c78fcd` — `Recupera politica de midia e cancelamento real, corrige build e endurece backend` (código, configuração, testes e `server/mediaPolicy.js`).
- `05b0d4b` — `Documenta status real do projeto na branch de integracao`.
- `52eace7` — `Adiciona teste E2E real, corrige editor, biblioteca, agentes e limpeza de voz` (código, testes, `package-lock.json`, Dockerfile, `.env.example`, `render-service.js`, `server/tempMedia.js`, `src/sceneUtils.js`, `src/libraryUtils.js`).
- `c19cde7` — `Atualiza status real do projeto com E2E de render e correcoes`.
- `fa5ccdc` — `Registra auditoria real somente leitura de Render, Vercel e Supabase` (`STATUS_DO_PROJETO.md` e `docs/AUDITORIA_INTEGRACAO_REAL_2026-12-28.md`, sem push/merge/deploy/SQL).
- `b902a16` — `Melhora erros de integracao no frontend e adiciona testes HTTP de agentes` (`src/apiUtils.js`, tratamento de HTML/não-JSON em `App.jsx`, `AgentsPanel.jsx`, `AIConnections.jsx` e `CharacterCreator.jsx`, `tests/agents-http.test.js`, `tests/api-utils.test.js`, timeout dos testes HTTP).
- Commit seguinte — atualização deste `STATUS_DO_PROJETO.md` com os resultados desta etapa.

### Observação sobre PRs
- As PRs #3 e #4 continuam **OPEN** no GitHub; nada foi mergeado no remoto. A branch `integracao/estudio-ia` é local e não foi enviada (sem push).
- `render.yaml` manteve `name: Opradodigital` e `branch: main`; não foi alterado nesta etapa. O deploy do Render a partir de `main` ainda não contém a integração até revisão/merge/envio autorizados.

---

## 3. Ambiente local de render (real)

- **FFmpeg/ffprobe 8.1.4** instalados no Alpine 3.24.2 aarch64 do workspace.
- **Chromium 158.0.8127.107 (musl)** obtido do pacote Alpine `chromium-158.0.8127.107-r0.apk` e extraído em `/tmp/opencode/alpine-chrom`, com `LD_LIBRARY_PATH` próprio.
- **Adaptações locais (fora do repositório):**
  - `/tmp/opencode/bin/chromium`: wrapper que adiciona `--no-sandbox --disable-dev-shm-usage` e `LD_LIBRARY_PATH`.
  - `/tmp/opencode/bin/setpriv`: wrapper que remove `--pdeathsig SIGKILL`, incompatível com o BusyBox `setpriv` deste ambiente; o Remotion no Linux o utiliza.
- **Render real avulso:** `/tmp/opencode/render-out/video-job-1798435388392-c7cc6011.mp4`, 361.451 bytes, 2 s de vídeo (60 frames, 30 fps), 1920x1080, H.264 + AAC, duração 2,048 s, `ffprobe` OK, ~39,6 s de render.
- **No repositório:** `render-service.js` lê `REMOTION_BROWSER_EXECUTABLE` e repassa `browserExecutable` a `selectComposition` e `renderMedia`. O `Dockerfile` define `ENV REMOTION_BROWSER_EXECUTABLE=/usr/bin/chromium` e não baixa mais o Chrome Headless Shell com `npx remotion browser ensure`.

---

## 4. Alterações realizadas nesta etapa

### 4.1 Render, navegador e teste E2E (`render-service.js`, `Dockerfile`, `tests/render-e2e.test.js`)
- Suporte a `REMOTION_BROWSER_EXECUTABLE` (sem alterar o comportamento padrão quando ausente).
- `Dockerfile`: `npm ci --legacy-peer-deps` (instalação reproduzível pelo `package-lock.json`), Chromium do sistema via `REMOTION_BROWSER_EXECUTABLE=/usr/bin/chromium`, remoção do download `npx remotion browser ensure`.
- `package.json`: dependências que estavam como `latest` foram fixadas nas versões instaladas (`react`/`react-dom` 19.3.1, `vite` 8.4.6, `@vitejs/plugin-react` 6.4.0, `three` 0.188.0, `lucide-react` 1.96.0); `package-lock.json` novo commitado.
- `.env.example`: documenta `REMOTION_BROWSER_EXECUTABLE`.
- `tests/render-e2e.test.js`: E2E opcional (só roda com `E2E_RENDER=1` e `REMOTION_BROWSER_EXECUTABLE`), usando Supabase falso HTTP em memória.

### 4.2 Limpeza de áudio temporário (`server/tempMedia.js`, `server.js`)
- `removerMidiaTemporaria` apaga o arquivo parcial (usando `path.basename`, sem sair de `OUTPUT_DIR`) e libera a posse em `temporaryMediaOwners`.
- `GET /api/testar-voz` e `POST /api/voz` agora limpam arquivo e posse quando a geração EdgeTTS falha; `testar-voz` ganhou sufixo aleatório no nome para evitar colisão no mesmo milissegundo.
- Limitação: a limpeza é testada diretamente na função (`tests/temp-media.test.js`); uma falha real do EdgeTTS não foi reproduzida de forma determinística nos testes de rota.

### 4.3 Editor de cenas (`src/sceneUtils.js`, `src/EditorCenas.jsx`, `tests/editor-utils.test.js`)
- Duração limitada ao intervalo 1–300 s tanto ao digitar quanto ao normalizar dados existentes.
- Mover, excluir e adicionar cenas mantém `sceneDurations` alinhado à quantidade de cenas (antes podia ficar com `undefined`/tamanho divergente).
- Novas cenas já nascem com `camera`, `transicao`, `legendaCustom`, `notaAudio` e `durationInSeconds`, e usam id único (`crypto.randomUUID` quando disponível).
- Funções puras extraídas para `sceneUtils.js` e cobertas por 3 testes.

### 4.4 Biblioteca de vídeos (`src/libraryUtils.js`, `src/App.jsx`, `tests/library-utils.test.js`)
- Deduplicação: vídeo renderizado no servidor é salvo no aparelho com `renderJobId` e não aparece duplicado como item local + item da nuvem. Se o item local for excluído, o item da nuvem volta a aparecer.
- Nomes de download saneados (`nomeArquivoDownload`): sem acentos/caracteres inválidos, limite de 80 caracteres, extensão garantida. Aplicado ao vídeo pronto, itens locais e itens da nuvem.
- URLs `blob:` da nuvem são revogadas ao trocar de usuário, ao sair da lista e ao desmontar; abrir vídeo da nuvem tem estado “Abrindo...” e evita cliques duplicados.
- Limitação: a biblioteca em nuvem continua sem botão de exclusão do item remoto (só a biblioteca local exclui); não há rota `DELETE` autenticada para `videos_finais`/Storage no backend.

### 4.5 Equipe dos 12 agentes (`agents/orchestrator.js`, `agents/registry.js`, `src/AgentsPanel.jsx`, `tests/agents-orchestrator.test.js`)
- **IA real adicionada aos agentes que o registro já anunciava como híbridos, mas executavam só localmente:** Avatar (refina fichas de consistência), Mundo (cenários/paleta), Cinema (storyboard, agora com IA sempre que `usarIA` está ativo; antes exigia flag `enriquecerComIA` que a interface não enviava) e Vision (guia visual e prompts de imagem). Script já tinha IA; os 5 consomem 5 chamadas de IA quando o modo IA está ativo (dentro do limite padrão de 8).
- Respostas de IA são validadas e sanitizadas (nomes, cores hex, câmera/transição permitidas, limites de tamanho); se um agente falhar, a execução fica `parcial` com o erro registrado e os outros continuam. O limite `MAX_AGENT_AI_CALLS` é respeitado e reportado.
- `saidasEsperadas` do registro alinhadas às saídas reais: Atlas, Script (`title`, `genero`, `scenes`), Voice (`planoVoz`) e Editor (`projetoMontado` com legendas) agora entregam exatamente o que declaram; teste percorre os 12 agentes e confere cada chave declarada.
- Voice descrito com precisão: planeja/dividir narração e estima duração; a síntese do áudio ocorre em `POST /api/voz`. Sonic permanece `parcial_planejamento` (sem geração externa de música/SFX).
- `AgentsPanel`: status desconhecido não é mais exibido como “Ativo (local)”, e o estilo visual do projeto é enviado ao orquestrador.
- Testes do orquestrador: 4 (pipeline local + contrato de saídas, modo IA com 5 agentes híbridos, falha parcial de IA, limite de chamadas).

### 4.6 Estilo visual no projeto (`src/App.jsx`, `server.js`)
- Seletor “Estilo visual” no Criador de histórias (2D animado, 3D, Realista, Anime, Cartoon, Documentário, Publicidade).
- `estiloVisual` é enviado a `POST /api/organizar-roteiro` (incluído no prompt), ao painel/orquestrador dos agentes e ao payload de renderização.

### 4.7 Robustez anterior preservada
- `server/mediaPolicy.js` (bloqueio de mídia externa/interna), cancelamento real via `makeCancelSignal`, build que falha sem `VITE_SUPABASE_*`, `verify:build`, startup não bloqueante, 404/erros JSON para API/CORS/SPA ausente e limpeza de `temporaryMediaOwners` em arquivos expirados continuam no código e passando nos testes.

### 4.8 Comunicação frontend ↔ backend (`src/apiUtils.js`, telas e `tests/agents-http.test.js`)
- **Respostas HTML/não-JSON:** `lerRespostaJson` lê o corpo como texto e, se não for JSON, lança uma mensagem clara quando detecta HTML (`MENSAGEM_RESPOSTA_HTML`, orientando conferir `VITE_VOICE_API_URL`) ou avisa “formato inesperado” nos demais casos. Aplicado em `App.jsx` (roteiro, voz, render assíncrono e status do job, legendas, biblioteca), `AgentsPanel.jsx`, `AIConnections.jsx` e `CharacterCreator.jsx`.
- **Erros por status:** `mensagemDeErro` prioriza `mensagem`/`erro`/`error.message` do backend e traduz 400/401/403/404/413/429/5xx quando não há detalhe. Assim, erros de autenticação, limite ou servidor deixam de aparecer como falha genérica.
- **Validação de mídia:** `validarTipoMidia` recusa HTML/JSON onde se espera `audio/*` ou `video/*` (download do áudio de voz, abertura do MP4 renderizado, vídeo da biblioteca em nuvem e conteúdo para salvar), aceitando `application/octet-stream`. Evita salvar uma página HTML como se fosse MP4/áudio.
- **Sem URL fixa de produção:** o fallback para `window.location.origin` continua existindo para o caso de frontend e backend no mesmo domínio (Render); quando a hospedagem é separada (Vercel), o erro agora explica que falta configurar `VITE_VOICE_API_URL`.
- **Teste HTTP de agentes e integrações (`tests/agents-http.test.js`):** sobe `server.js` real com Supabase falso em memória e Ollama falso local (zero custo/rede externa) e cobre:
  - `POST /api/agentes/executar` sem token → 401; modo local → 12 etapas, `chamadasIA: 0`, nenhuma chamada ao Ollama;
  - modo híbrido `usarIA: true` → 5 chamadas `/api/chat` no Ollama falso com `format: "json"`, saídas `ia:ollama` para Script/Avatar/Mundo/Cinema/Vision, 2 cenas, 10 s totais e 300 tokens contabilizados;
  - histórico `GET /api/agentes/execucoes` persistido em `agent_runs` e isolado entre usuários A e B;
  - `POST /api/organizar-roteiro` via Ollama falso (título, cenas, provedor, modelo e tokens);
  - `POST /api/ia/testar-conexao` para Ollama;
  - `POST /api/legendas` com as cenas retornadas gera SRT com o diálogo;
  - `POST /api/agentes/plano` sem autenticação retorna plano com 12 agentes no catálogo;
  - `GET /api/videos` isola a biblioteca de A e B e não devolve `storage_path`; B recebe 404 ao tentar abrir o vídeo de A por `job-a-1`;
  - `POST /api/voz` com token rejeita texto vazio ou acima de 1000 caracteres com 400 antes de qualquer chamada externa de TTS.
- **Testes unitários de `apiUtils` (`tests/api-utils.test.js`):** 4 testes cobrindo detecção de HTML (header e corpo), JSON válido/vazio, formato inesperado, tradução de erros e validação de mídia.
- **Estabilidade da suíte:** o timeout de inicialização dos testes HTTP que sobem `server.js` foi ampliado de 8 s para 20 s; sob execução paralela de todos os arquivos, um servidor levou mais de 8 s para responder na primeira rodada.

---

## 5. Evidências de verificação local

Executado em 2026-12-28, neste workspace (Node v24.24.0, npm 11.12.1):

| Verificação | Resultado |
|---|---|
| `npm test` | **42 testes: 41 passando, 1 ignorado (E2E sem env), 0 falhas** (~13,6 s) |
| `PATH=/tmp/opencode/bin:$PATH E2E_RENDER=1 REMOTION_BROWSER_EXECUTABLE=/tmp/opencode/bin/chromium node --test tests/render-e2e.test.js` | **1/1 passando** em 110,2 s (dois renders MP4 reais: job do usuário A + job recuperado do usuário B) |
| `node --test tests/agents-http.test.js tests/api-utils.test.js` | **5/5 passando** (HTTP real + Supabase falso + Ollama falso; utilitários de resposta) |
| `npm run verify:build` | Passou após a última alteração de código: `index-Bd2tJF1t.js` (2.073.478 bytes) com `createRoot(`, telas, Supabase e backend embutidos |
| `npm ci --dry-run --legacy-peer-deps` | `up to date` (novo `package-lock.json` consistente com `package.json`) |
| `node --check` | OK em `server.js`, `render-service.js`, `server/mediaPolicy.js`, `server/renderPersistence.js`, `server/tempMedia.js`, `agents/*.js`, `src/apiUtils.js`, `tests/agents-http.test.js`, `tests/api-utils.test.js`, `scripts/verify-build.mjs` |
| `git diff --check` | Sem erros de whitespace |
| `ffprobe` no MP4 do render real avulso | H.264 1920x1080 30 fps, 60 frames, AAC, 2,048 s, 361.451 bytes |

Observações:
- `node --check` não se aplica a `.jsx`; a validação dos `.jsx` é feita pelo build Vite (`verify:build`).
- O build Docker não foi executado neste workspace (sem Docker); a mudança do Dockerfile precisa ser confirmada em `docker build`/Render.
- O E2E é opcional por design para não exigir Chromium/FFmpeg na suíte rápida local. Rodar sem `E2E_RENDER=1` apenas ignora o teste.

---

## 6. O que o E2E real cobre (com Supabase falso em memória)

`tests/render-e2e.test.js` sobe `server.js` real apontando `SUPABASE_URL` para um servidor HTTP local que implementa `/auth/v1/user`, `/rest/v1/*` (tabelas `render_jobs`, `videos_finais`, `agent_runs`, com filtros/ordenação/upsert) e `/storage/v1/object/videos-finais/*` (upload, leitura e `Range`). Foram validados:

1. **Autenticação:** `POST /api/render/jobs` sem token e com token inválido retornam 401.
2. **Política de mídia:** imagem com URL externa é recusada com 400 antes de renderizar.
3. **Agentes:** execução local dos 12 agentes pelo endpoint real, com histórico em `agent_runs` isolado por usuário (A vê 1 execução; B vê 0).
4. **Fila e isolamento:** usuário A cria job (HTTP 202, id `job-*`); usuário B recebe 404 ao consultar e não vê o job na listagem.
5. **Render MP4 real:** job conclui com 100%, `videoUrl` `/api/videos/by-job/<id>/content`, métricas de 30 frames a 30 fps, MP4 com assinatura `ftyp` e tamanho > 10 kB.
6. **Persistência:** RPC `claim_render_job` e `complete_render_job` chamadas; linha do job concluída com `worker_id`/lease limpos; objeto MP4 no Storage; registro em `videos_finais` com `user_id` e caminho `user/job/uuid.mp4`.
7. **Biblioteca:** `GET /api/videos` retorna 1 vídeo para A e 0 para B; conteúdo exige token; B recebe 404; A recebe 200 com `video/mp4` e `Cache-Control: private, no-store`; `Range: bytes=0-99` retorna 206 com `content-range` e bytes corretos; URL legada `/videos/<arquivo>` exige token e confere o dono.
8. **Recuperação após reinício:** servidor é encerrado, um job `em_fila` do usuário B é inserido no “banco” e o servidor sobe de novo; o job é recuperado, reivindicado via RPC, renderizado, finalizado e o MP4 fica disponível apenas para B.

Complementarmente, `tests/agents-http.test.js` cobre em HTTP os fluxos de agentes (local e híbrido com Ollama falso), organização de roteiro, legendas, plano do Atlas, teste de conexão, isolamento da biblioteca em nuvem e validação de voz — sem chamadas externas pagas.

**O que esse teste não prova:** RLS/autenticação reais do Supabase, comportamento real do Storage gerenciado, limites de rede/cota, render em container de produção e prazos de expiração.

---

## 7. Auditoria dos 12 agentes

| Agente | Status | Executa de verdade? |
|---|---|---|
| Atlas | `ativo_local` | Sim: seleciona agentes, monta ondas paralelas e plano real (sem custo de IA). |
| Script | `ativo_hibrido` | Sim: estrutura roteiro em cenas localmente ou via IA (quando `usarIA` e há roteiro). |
| Avatar | `ativo_hibrido` | Sim: fichas/elenco por cena localmente e refinamento real via IA quando ativada. |
| Mundo | `ativo_hibrido` | Sim: cenários/paleta locais e geração real via IA quando ativada. |
| Cinema | `ativo_hibrido` | Sim: storyboard local e via IA quando ativada. |
| Vision | `ativo_hibrido` | Sim: guia visual + prompts locais ou via IA quando ativada. |
| Voice | `ativo_local` | Sim, em parte: planeja/dividir narração e estima duração; o áudio real é gerado por `POST /api/voz` (EdgeTTS), fora do pipeline. |
| Sonic | `parcial_planejamento` | **Parcial:** sugere trilha por gênero e cues de SFX por cena; não gera arquivos de música/SFX. |
| Motion | `ativo_local` | Sim: diretrizes de ação/câmera/transição por cena. |
| Legenda | `ativo_local` | Sim: gera SRT, VTT, blocos e alertas de acessibilidade reais. |
| Editor | `ativo_local` | Sim: consolida cenas, durações, direção e legendas em `projetoMontado`. |
| Guardião | `ativo_local` | Sim: auditoria objetiva com erros, avisos, recomendações e nota. |

Conclusão: **nenhum agente ativo simula resultado**. O único incompleto é **Sonic** (planejamento sem síntese), explicitamente sinalizado no registro, na UI e nas saídas.

---

## 8. O que está concluído, parcial ou pendente/bloqueado

### Concluído e verificado localmente
- Integração `origin/main` + `audit-pr4` + PR #3; PR #4 confirmada contida; `render.yaml` mantido com `Opradodigital`.
- Política de mídia, cancelamento real e robustez do backend (etapa anterior, testes mantidos).
- Renderização MP4 real neste ambiente (avulsa e via fila/E2E), com H.264/AAC confirmados por `ffprobe`.
- E2E real do backend com Supabase simulado: auth, isolamento, fila, render, Storage, biblioteca, Range e recuperação pós-reinício.
- Limpeza de temporários de voz em falha; editor de cenas; biblioteca (deduplicação, nomes de download, URLs `blob:`); agentes híbridos com IA real e contrato de saídas; estilo visual no projeto.
- Frontend trata respostas HTML/não-JSON com mensagem clara em roteiro, voz, render, legendas, biblioteca, personagens, agentes e conexões de IA; valida `content-type` de áudio/vídeo antes de usar o conteúdo.
- Testes HTTP com `server.js` real + Supabase falso + Ollama falso para agentes (local e híbrido), histórico isolado, organizar roteiro, plano, teste de conexão, legendas, biblioteca isolada e validação de voz; 4 testes unitários de `apiUtils`.
- `package-lock.json` reproduzível, `npm ci --dry-run` OK, Dockerfile usando Chromium do sistema e `npm ci`.
- 41 testes não-E2E + 1 E2E real passando; `verify:build`, `node --check` e `git diff --check` OK.

### Parcial (implementação existe; validação real pendente)
- **Supabase real (auth, RLS, RPCs, `agent_runs`, `videos_finais`, Storage):** só validado contra o servidor falso em memória; não testado contra o projeto Supabase real nesta etapa.
- **Docker/Render:** Dockerfile alterado para `npm ci` e Chromium do sistema; não houve `docker build` aqui. Confirmar que `/usr/bin/chromium` existe no `node:22-bookworm-slim` com os pacotes atuais e que o build recebe `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLIC`.
- **Vercel/Cloudflare:** continuam precisando das variáveis `VITE_*` de build e novo deploy autorizado.
- **Provedores de IA (incluindo Ollama):** ramos de IA dos agentes testados com `chamarIA` simulado e pelo adaptador HTTP contra um Ollama falso local (5 chamadas JSON no modo híbrido); sem chamadas reais a Gemini/OpenAI/Anthropic/OpenRouter/Groq/Mistral/DeepSeek/xAI/Ollama reais aqui.
- **Voz real (EdgeTTS):** rotas existem e a limpeza em falha foi testada na função auxiliar; geração real de voz contra o serviço EdgeTTS não foi validada nesta etapa.
- **Personagens 3D / interface:** compilam; falta validação visual/WebGL em celular e computador reais.
- **Biblioteca em nuvem:** listagem, reprodução e download autenticados funcionam; exclusão de item remoto (tabela + Storage) ainda não existe.

### Pendente / bloqueado
- Push da branch `integracao/estudio-ia` e eventual abertura/atualização de PR (requer autorização; não feito).
- Merge das PRs #3 e #4 no GitHub e deploy autorizado.
- Configurar variáveis de build no Render/Vercel/Cloudflare; validar `/api/status`, login, agentes, render e biblioteca nos ambientes publicados.
- `supabase/schema.sql`: **não executado nem reexecutado nesta etapa**; o schema já foi aplicado em produção e nenhuma migração/ajuste de RLS deve ser rodado sem avaliação e autorização.
- Síntese real de música/SFX (Sonic), exclusão de vídeo na nuvem, vídeos longos (até 1800 s), teste de carga multiusuário e meta de 50 vídeos/dia continuam pendentes de produto/infraestrutura.

---

## 9. Riscos e observações para a próxima etapa

1. **Build Docker + Vite:** o `Dockerfile` exige `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC` e (opcionalmente) `VITE_VOICE_API_URL` como `ARG`/`ENV` antes de `npm run build`. O `render.yaml` não declara `buildArgs` de Docker; confirmar como o Render injeta essas variáveis ou migrar para configuração de runtime (ex.: `/config.js` gerado pelo servidor). Sem elas o build falha de propósito, em vez de publicar bundle vazio.
2. **Chromium no Docker:** `REMOTION_BROWSER_EXECUTABLE=/usr/bin/chromium` foi validado localmente com um Chromium musl extraído manualmente; no Debian bookworm do Dockerfile o caminho e as bibliotecas precisam ser confirmados no primeiro `docker build`/deploy. O wrapper local de `setpriv` era específico do Alpine/BusyBox e não é necessário no Debian.
3. **URLs de download:** nomes de arquivo agora são saneados no cliente; o backend continua servindo o conteúdo via proxy autenticado, sem `Content-Disposition`, o que é suficiente para o download via `blob:` + atributo `download`.
4. **E2E e tempo:** o E2E leva ~100 s (dois renders reais) e é opt-in; incluir em CI apenas em runner com FFmpeg e Chromium.
5. **Cancelamento de render:** o timeout aguarda até 30 s o encerramento após `cancel()`; comportamentos de processo filho em container real ainda merecem observação.
6. **`VITE_VOICE_API_URL`:** o fallback para `window.location.origin` só funciona quando o frontend e o backend estão no mesmo domínio; em hospedagem separada, configurar no build. Sem essa variável na Vercel, o frontend agora exibe uma mensagem explícita ao receber o HTML da SPA em rotas de API, mas continua sem conseguir operar o backend.

---

## 10. Próximos passos sugeridos (em ordem)

1. Revisar o diff da branch `integracao/estudio-ia` (até `b902a16` e o commit deste status) e autorizar push/PR.
2. Rodar `docker build` com as variáveis `VITE_*` e validar o Chromium do sistema; confirmar no Render após deploy autorizado.
3. Em staging com credenciais reais: validar login Supabase, RLS, RPCs de fila, Storage, biblioteca e recuperação de jobs; depois repetir o E2E apontando para o Supabase real.
4. Validar visualmente em celular e computador: editor de cenas, seletor de estilo, biblioteca sem duplicatas, prévia 3D/WebGL e download do MP4.
5. Avaliar pendências de produto: exclusão de vídeo na nuvem, geração real de voz no pipeline e síntese de música/SFX (Sonic).
6. Só então planejar merge das PRs #3/#4, atualização da `main` e deploy autorizado.

---

## 11. Auditoria de integração real — 2026-12-28 (somente leitura)

O objetivo foi iniciar a verificação real de Supabase, Render, Vercel e Cloudflare, separando o que pode ser testado com segurança do que exige autorização. **Nenhum SQL, push, merge, deploy ou escrita em produção foi realizado.** O relatório completo, com respostas HTTP e limites de cada teste, está em [`docs/AUDITORIA_INTEGRACAO_REAL_2026-12-28.md`](docs/AUDITORIA_INTEGRACAO_REAL_2026-12-28.md).

### Achados objetivos

- **Render (`https://opradodigital.onrender.com`) está ativo, mas roda a versão antiga `2.0.0` da `main`**, não a branch `integracao/estudio-ia` (`2.1.0`). `/api/status` retorna `supabaseConfigurado: true`, `cofreConfigurado: true`, `authVozRenderAtiva: true`, `corsRestrito: false`.
- **Rotas novas ausentes no deploy:** `/api/agentes`, `/api/render/metricas`, `/api/render/jobs` e `/api/videos` caem no fallback HTML (200 com SPA) no GET; `POST /api/render/jobs`, `/api/agentes/executar` e `/api/agentes/plano` retornam 404 HTML. As rotas antigas protegidas (`/api/render`, `/api/voz`, `/api/testar-voz`, `/api/ia/conexoes`) retornam 401 sem token.
- **CORS aberto no Render:** `corsRestrito: false`; o preflight de `https://est-dio-ia-green.vercel.app` retorna `access-control-allow-origin: *` (conferir/definir `ALLOWED_ORIGINS` após autorização).
- **Vercel principal (`https://est-dio-ia-green.vercel.app`)** está ativo e serve bundle antigo `index-EOYy7aOn.js` (1.494.387 bytes), com rotas `/api/voz`, `/api/render`, `/api/organizar-roteiro`, `/api/ia/*` e backend embutido `https://opradodigital.onrender.com`; não contém biblioteca por `renderJobId`, `/api/videos`, fila assíncrona, agentes nem `estiloVisual`. O domínio alternativo `https://est-dio-ia.vercel.app` tem bundle ainda mais antigo e incompleto.
- **Supabase público:** Auth GoTrue `v2.200.0` saudável (`/auth/v1/settings` 200, provedor `email`, cadastro aberto, confirmação de e-mail exigida; `/auth/v1/health` 200). Com a chave publicável do bundle, `SELECT` anônimo em `personagens`, `projetos`, `agent_runs`, `render_jobs` e `videos_finais` retornou `[]`; `ai_connections` retornou 401; RPC `claim_render_job` como anon retornou 404 (não exposta); Storage anônimo não entrega bucket/objeto (`Bucket not found`/`not_found`). Nada disso ainda prova RLS com usuário real, existência/configuração do bucket privado via service role, nem funcionamento das RPCs.
- **Cloudflare Worker não localizado:** não há código/configuração de Worker no repositório nem URL `*.workers.dev` no bundle publicado. O frontend publicado chama o Render diretamente. O header `server: cloudflare` nas respostas do Render é apenas o proxy de borda da Render.

### O que foi testado com segurança (sem autorização especial)

Sondagens HTTP somente leitura e sem login: páginas/assets públicos da Vercel, `/api/status` e `/api/ia/provedores` do Render, chamadas sem token a rotas protegidas para confirmar 401/404, preflight CORS, endpoints públicos do Supabase Auth e `SELECT`/listagens anônimas bloqueadas pelo RLS.

### O que exige autorização expressa

- Push da branch, abertura/atualização de PR e deploy na Vercel/Render (incluindo configurar `VITE_*`/`ALLOWED_ORIGINS` no Render).
- Login real e testes autenticados de RLS/isolamento entre duas contas (senha/código digitados pelo próprio usuário; nunca pedir credenciais no chat).
- Escritas reais em produção: personagens/projetos, execução de agentes, criação de job de render, upload de MP4 ao Storage — geram dados residuais sem rota/SQL de limpeza automática. Preferível em staging; em produção, só com autorização específica.
- Uso de chaves reais de IA (cota/custo) e informar a URL/repositório do Cloudflare Worker, caso exista.

### Conclusão desta auditoria

A integração real **não está aprovada**: o deploy público atual valida apenas a `main` v2.0.0. A branch `integracao/estudio-ia` tem validação local forte (42 testes, incluindo HTTP com Ollama falso, + E2E real com Supabase simulado + render MP4 real), mas, para auditoria real das entregas novas, primeiro é necessário autorizar publicação da branch (ou indicar ambiente de staging) e combinar como serão feitos os testes autenticados e de escrita.

---

## 12. Preparação do ambiente de testes (staging) — 2026-12-28

Detalhamento completo em [`docs/AMBIENTE_TESTES_STAGING.md`](docs/AMBIENTE_TESTES_STAGING.md). Nenhum merge, alteração na `main`, alteração em produção (`Opradodigital`), SQL ou publicação de Worker foi executado.

### 1. O que foi concluído
- Branch `integracao/estudio-ia` confirmada já publicada em `origin/integracao/estudio-ia` (commit anterior `1158ba3`, 18 commits à frente de `origin/main` `7d52e49`).
- Diagnóstico completo somente leitura de GitHub checks/PRs, Vercel, Render, Supabase e Cloudflare Worker `pradodigital`.
- Causa raiz da falha da Cloudflare na PR #4 identificada: **todas** as branches fora de `main` falham no Workers Builds (inclusive PR #5, que alterou apenas `render.yaml`); e o Worker ativo em `main` foi compilado sem `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLIC` (bundle truncado com `Error("Configurações do Supabase não encontradas.")`).
- Causa raiz dos bloqueios da Vercel identificada: **23 projetos duplicados** (`sites-pradoz`) conectados ao mesmo repositório estouram o limite diário (`Deployment rate limited`), e na `integracao/estudio-ia` (`1158ba3`) os 23 falham com `Deployment has failed`.
- Criado [`render.staging.yaml`](render.staging.yaml) separado (`estudio-ia-staging`, branch `integracao/estudio-ia`, sem segredos de produção), mantendo `render.yaml` (`Opradodigital`, `main`) intacto.
- Adicionado diagnóstico seguro de runtime em `GET /api/status` (`runtime: { node, ffmpegDisponivel, chromiumDisponivel, chromiumConfigurado }`, cacheado no startup e sem caminhos/segredos) com testes unitários e validação HTTP.
- Criado [`docs/AMBIENTE_TESTES_STAGING.md`](docs/AMBIENTE_TESTES_STAGING.md) com o passo a passo para Draft PR, Vercel Preview, Render staging, Supabase staging e Cloudflare.

### 2. Arquivos alterados nesta etapa
- `server/runtimeDiagnostics.js` (novo)
- `server.js` (inclui `runtime` em `GET /api/status`)
- `tests/runtime-diagnostics.test.js` (novo)
- `tests/backend-http.test.js` (valida campos booleanos/string de `runtime`)
- `render.staging.yaml` (novo — Blueprint separado de staging)
- `docs/AMBIENTE_TESTES_STAGING.md` (novo)
- `STATUS_DO_PROJETO.md` (esta seção)

### 3. Commits criados
- Commit local desta etapa sobre `1158ba3` (registrado no `git log` após este update; **não enviado** por push ainda porque `gh`/push exige autenticação/autorização).

### 4. Testes realizados
- `npm test`: **44 testes — 43 aprovados, 1 ignorado (E2E opt-in), 0 falhas** (~12,4 s).
- `npm run verify:build`: aprovado (`index-Bd2tJF1t.js`, 2.073.478 bytes).
- `npm install --dry-run` (sem `--legacy-peer-deps`): `up to date` (sem conflito de peer deps).
- `node --check` em `server.js`, `server/runtimeDiagnostics.js`, `tests/runtime-diagnostics.test.js`, `tests/backend-http.test.js` e `git diff --check`: OK.
- Sondagens externas somente leitura:
  - `GET https://opradodigital.onrender.com/api/status` → 200 (`versao: "2.0.0"`, `supabaseConfigurado: true`, `cofreConfigurado: true`, `corsRestrito: false`, `authVozRenderAtiva: true`, após cold start ~38 s).
  - `GET https://est-dio-ia-green.vercel.app/` → 200 (bundle antigo `index-EOYy7aOn.js`, 1.494.387 bytes, com `supabase.co` e `opradodigital.onrender.com`).
  - `GET https://pradodigital.prado-otavio77.workers.dev/` → 200 (`index-CiFlyT6z.js`, 229.263 bytes, termina com `Error("Configurações do Supabase não encontradas.")`; `/api/status` devolve HTML da SPA).

### 5. URLs dos ambientes
- Repositório / Draft PR: `https://github.com/pradootavio77-boop/Est-dio-ia/compare/main...integracao/estudio-ia?expand=1`
- Render produção (`Opradodigital`, `main` 2.0.0): `https://opradodigital.onrender.com`
- Vercel produção (`est-dio-ia`, bundle antigo): `https://est-dio-ia-green.vercel.app`
- Cloudflare Worker ativo (quebrado, sem `VITE_*` e sem proxy de API): `https://pradodigital.prado-otavio77.workers.dev`
- Render staging (`estudio-ia-staging`): **pendente de criação no painel Render** usando `render.staging.yaml`.
- Vercel Preview `integracao/estudio-ia`: **pendente** (23/23 falharam em `1158ba3`).

### 6. Problemas encontrados
1. **23 projetos Vercel duplicados** vinculados ao mesmo repositório (`sites-pradoz`), causando `Deployment rate limited` em `main` e PR #3.
2. **Vercel Preview `integracao/estudio-ia` (`1158ba3`)**: 23/23 `Deployment has failed` (log exige Vercel CLI autenticada: `npx vercel inspect dpl_7BEqcoVLDTJJAPWJM3SwmjfXSRgK --logs`; hipótese principal: `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLIC` ausentes no ambiente Preview).
3. **Cloudflare Worker `pradodigital`**: ativo, mas quebrado (sem `VITE_*` e sem proxy de API); falha em **todas** as branches fora da `main`, incluindo PR #4 (Build `29806037-d045-48d7-a35e-03d350e292ec`) e `integracao/estudio-ia` (Build `7be5db17-d412-474d-9f5f-5a296760f8e4`).
4. **Supabase Preview desativado** (`odjgaosbuuykqnsveiup`): sem branch de preview associada; não há projeto de staging confirmado.
5. **Render produção**: ainda na `main` v2.0.0, com `corsRestrito: false` e cold start alto (~38 s).
6. **Ambiente local**: `docker`, `chromium`, `vercel`, `wrangler` e `render` CLI não estão instalados; `gh` não está autenticado.

### 7. Tarefas bloqueadas (exigem login/painel externo ou autorização)
- Abrir a PR Draft via CLI (`gh auth status` = não logado, sem `GH_TOKEN`).
- Push do novo commit local (requer confirmação do usuário e autenticação Git/GitHub).
- Inspecionar logs privados da Vercel (`dpl_7BEqcoVLDTJJAPWJM3SwmjfXSRgK`) e da Cloudflare (build `29806037-...`), e limpar os projetos duplicados na Vercel.
- Criar o serviço `estudio-ia-staging` no Render e o projeto gratuito de staging no Supabase (sem usar segredos de produção nem ativar planos pagos).
- Testar login real, RLS, Storage e render MP4 real em staging (e `docker build`, pois Docker não está instalado aqui).

### 8. Próxima etapa recomendada
1. Abrir a PR em modo **Draft** pelo link acima (sem fazer merge).
2. Limpar os projetos duplicados na Vercel (manter 1 principal) e configurar `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC` e `VITE_VOICE_API_URL` para **Preview**.
3. Criar um projeto gratuito separado no Supabase (`estudio-ia-staging`) e o serviço `estudio-ia-staging` no Render usando [`render.staging.yaml`](render.staging.yaml).
4. Conferir `GET https://<staging>.onrender.com/api/status` (`versao: "2.1.0"`, `runtime.ffmpegDisponivel: true`, `runtime.chromiumDisponivel: true`, `corsRestrito: true`).
5. Executar em staging o roteiro real: 12 agentes, roteiro, editor, biblioteca, voz, render MP4 e isolamento entre duas contas de teste.

---

## 13. Preparação para revisão e inventário de staging — 2026-12-28

Nenhum push, merge, alteração na `main`, exclusão na Vercel, SQL em produção, publicação de Worker ou criação de serviço pago foi realizado.

### Concluído
- **GitHub:** confirmado que `033ee4d` está **somente local** (`origin/integracao/estudio-ia` segue em `1158ba3`, 18 commits à frente de `origin/main` `7d52e49`; com `033ee4d` são 19 commits pendentes). Revisão completa da Draft PR preparada em [`docs/DRAFT_PR_REVIEW.md`](docs/DRAFT_PR_REVIEW.md).
- **Vercel:** inventário completo dos **23 projetos** (`projectId`, status em `main`, PR #3, PR #4 e `1158ba3`, e `dpl_*`) registrado em [`docs/AMBIENTE_TESTES_STAGING.md`](docs/AMBIENTE_TESTES_STAGING.md). Sondagem pública confirmou que `est-dio-ia-green.vercel.app` (`index-EOYy7aOn.js`, 1.494.387 bytes) é o único frontend antigo funcional localizado; `est-dio-ia.vercel.app`, `est-dio-ia-g6rh` e `est-dio-ia-tize` servem legado `index-63OgcZeK.js` (498.963 bytes); `opradodigital.vercel.app` e `zika10.vercel.app` servem bundle quebrado `index-Bab2JBWj.js`; `geradordeanimacao` e `gervideoanimacao` servem bundle quebrado `index-CiFlyT6z.js`.
- **Cloudflare:** confirmado que **todas as 7 branches/PRs fora de `main`** (PR #1, #2, #3, #4, #5, `audit-pr4` e `integracao/estudio-ia`) falham no Workers Builds — inclusive PR #5, que alterou apenas `render.yaml`. Documentada a causa de ausência de `VITE_*` (**Build Variables** vs **Runtime Variables**) e preparado o template **inativo** [`wrangler.example.jsonc`](wrangler.example.jsonc).
- **Supabase:** documentado em [`docs/AMBIENTE_TESTES_STAGING.md`](docs/AMBIENTE_TESTES_STAGING.md) o caminho gratuito (novo projeto `estudio-ia-staging` em vez de Branching pago) e o isolamento completo (6 tabelas com RLS, 2 RPCs restritas a `service_role` e bucket privado `videos-finais`).
- **Render:** [`render.staging.yaml`](render.staging.yaml) refinado (`dockerfilePath: ./Dockerfile` e opcionais comentados) e **validado automaticamente**: 16 chaves obrigatórias presentes, 7 `sync: false`, 3 `ARG` alinhados com `Dockerfile`, isolado de `Opradodigital`/`main` (`render.yaml` intacto).

### Arquivos modificados nesta etapa
- `render.staging.yaml` (inclui `dockerfilePath: ./Dockerfile` e opcionais comentados)
- `wrangler.example.jsonc` (novo — template **inativo**, ignorado pelo Wrangler)
- `docs/DRAFT_PR_REVIEW.md` (novo — texto, checklist e link da Draft PR)
- `docs/AMBIENTE_TESTES_STAGING.md` (atualizado com inventário dos 23 projetos Vercel, sondagens, Cloudflare, Supabase e Render)
- `STATUS_DO_PROJETO.md` (esta seção)

### Commits
- Commit local `033ee4d` (etapa anterior) — somente local.
- Commit local desta etapa sobre `033ee4d` — somente local (sem push).

### Testes executados e resultados
- Validação de `render.staging.yaml`: OK (16 keys obrigatórias, 7 `sync: false`, isolado de `Opradodigital`/`main`, `ARG`s alinhados com `Dockerfile`).
- `npm test`: **44 testes — 43 aprovados, 1 ignorado (`E2E real` opt-in, `# SKIP`), 0 falhas** (~14,9 s).
- `npm run verify:build`: aprovado (`index-Bd2tJF1t.js`, 2.073.478 bytes).
- `node --check` (10 arquivos: `server.js`, `render-service.js`, `server/runtimeDiagnostics.js`, `server/mediaPolicy.js`, `server/renderPersistence.js`, `server/tempMedia.js`, `server/aiProviders.js`, `agents/orchestrator.js`, `agents/registry.js`, `agents/subtitles.js`): **10/10 OK**.
- `git diff --check`: OK.

### Bloqueado (exige acesso externo ou autorização)
- `git push` da branch `integracao/estudio-ia` e abertura da Draft PR (`gh` não autenticado; push exige autorização).
- Ver logs privados de build na Vercel (`npx vercel inspect dpl_7BEqcoVLDTJJAPWJM3SwmjfXSRgK --logs`) e na Cloudflare (Build `29806037-d045-48d7-a35e-03d350e292ec`).
- Desconectar/remover projetos duplicados na Vercel e configurar variáveis `VITE_*` de **Preview**.
- Corrigir **Build Variables** / preview command (ou desativar Workers Builds) no Cloudflare Worker `pradodigital`.
- Criar o projeto gratuito `estudio-ia-staging` no Supabase e o serviço gratuito `estudio-ia-staging` no Render.

### Próxima ação necessária (autorizações exatas)
1. Autorizar `git push` da branch `integracao/estudio-ia` (incluindo `033ee4d` e o commit desta etapa) e abrir a **Draft PR** (sem merge).
2. Confirmar no painel Vercel qual projeto é dono de `est-dio-ia-green.vercel.app` e autorizar manter apenas 1 projeto (desconectando/removendo os 22 duplicados) + configurar `VITE_*` para **Preview**.
3. Autorizar criar o projeto gratuito `estudio-ia-staging` no Supabase (para rodar `schema.sql` **somente lá**) e o serviço gratuito `estudio-ia-staging` no Render.
4. Decidir se o Worker Cloudflare `pradodigital` deve ser corrigido (Build Variables + `wrangler.jsonc`) ou apenas desconectado do repositório.
