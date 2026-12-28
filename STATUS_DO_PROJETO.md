# Status do Projeto — Estúdio IA

Atualizado em: 2026-12-28

Branch de trabalho: `integracao/estudio-ia` (criada a partir de `origin/main`, commit `7d52e49`).
Nenhum push, deploy, merge de PR, SQL ou alteração em produção foi executado nesta etapa.

---

## 1. Resumo executivo

- **Integração de branches:** `origin/main` (PR #5, `Opradodigital`) + `audit-pr4` (commits `0248543` da PR #4 até `61321a6`, incluindo os dois commits locais `a812be2` e `61321a6`) + PR #3 (`c0b2624`, personagens 3D e consistência) reunidos em `integracao/estudio-ia`.
- **PR #4:** já estava totalmente contida em `audit-pr4` (`git log HEAD..origin/etapa-5/agentes-infra-fila-ollama` vazio); não foi necessário novo merge.
- **Branch do Claude (`64394d3`):** recursos ausentes foram portados para a integração: `server/mediaPolicy.js` (bloqueio de URLs externas/internas/arquivo e mídia local resolvida apenas para o dono) e cancelamento real do `renderMedia` com `makeCancelSignal` em `render-service.js`.
- **Frontend/build:** build agora falha com mensagem explícita quando faltam `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLIC` (antes "passava" gerando bundle vazio sem a aplicação). Script `npm run verify:build` comprova que o bundle gerado contém a aplicação completa e os marcadores esperados.
- **Backend:** servidor sobe e responde `/api/status` mesmo com Supabase lento/indisponível no boot; rotas `/api/*` desconhecidas e erros de CORS retornam JSON, não HTML da SPA.
- **Testes:** 26/26 passando localmente (eram 16), incluindo 10 novos testes de política de mídia, cancelamento real, HTTP do backend/CORS e proteção de mídia.
- **Pendências bloqueadas por ambiente:** renderização MP4 real (sem FFmpeg/Chromium/Docker aqui), testes com Supabase/Storage/IA reais e validação nos deploys públicos (Render/Vercel/Cloudflare).

Estimativa honesta de conclusão:
- **Código/integração local:** ~70%.
- **Validado ponta a ponta em ambiente real (produção/staging):** ~35–40%.

---

## 2. Commits e branches

### Estado de partida (auditoria)
- `origin/main`: `7d52e49` (PR #5 integrada, `render.yaml` com `name: Opradodigital`).
- `audit-pr4`: `61321a6` (8 commits à frente da `origin/main`: `0248543`, `502e6ce`, `4bb2d77`, `2db34c7`, `d3e6d1d`, `a33db02`, `a812be2`, `61321a6`).
- `origin/etapa-4/personagens-consistencia-3d` (PR #3, OPEN): `c0b2624`.
- `origin/etapa-5/agentes-infra-fila-ollama` (PR #4, OPEN): `0248543` — já ancestral de `audit-pr4`.
- `origin/correcoes/fila-seguranca-biblioteca` (Claude): `64394d3` — usada como referência para portar `mediaPolicy.js` e cancelamento real; a branch não foi mergeada.
- `origin/ajuste/render-yaml-nome-servico` (PR #5): `b428ff5` — já contida em `origin/main`.

### Commits da branch de integração
- `900f5bf` — `Integra audit-pr4 na branch de integracao` (merge de `audit-pr4` em `origin/main`; preserva `a812be2`/`61321a6` e mantém `Opradodigital` no `render.yaml`, revisado manualmente).
- `8c5278c` — `Integra PR #3 (personagens 3D e consistencia) na branch de integracao` (merge de `origin/etapa-4/personagens-consistencia-3d`; sem conflitos textuais).
- `2c78fcd` — `Recupera politica de midia e cancelamento real, corrige build e endurece backend` (código, configuração, testes e `server/mediaPolicy.js`).
- Commit seguinte — `Documenta status real do projeto na branch de integracao` (este arquivo).

### Observação sobre PRs
- As PRs #3 e #4 continuam **OPEN** no GitHub; nada foi mergeado no remoto. A branch `integracao/estudio-ia` é local e ainda não foi enviada (sem push).
- `render.yaml` manteve `name: Opradodigital` e `branch: main`, com as variáveis novas da `audit-pr4` (`RENDER_CONCURRENCY`, `MAX_RENDER_TIMEOUT_MS`, `TEMP_MAX_AGE_MS`, `VIDEO_MAX_AGE_MS`, `SUPABASE_VIDEO_BUCKET`, `OLLAMA_BASE_URL`, `OLLAMA_DEFAULT_MODEL` etc.).
- `render.yaml` não foi alterado nesta etapa; o deploy do Render a partir de `main` ainda não contém a integração até que a branch seja revisada/mergeada e enviada com autorização.

---

## 3. Alterações realizadas nesta etapa

### 3.1 Segurança de mídia no render (`server/mediaPolicy.js`, `server.js`)
- Criado `server/mediaPolicy.js` a partir da branch `64394d3`, adaptado ao modelo de mídia autenticada da `audit-pr4`:
  - `midiaSegura`: aceita apenas `data:image/*` (imagem) / `data:audio/*` (áudio) ou caminho local `/videos/<arquivo>` com extensão permitida; descarta host externo e normaliza para `127.0.0.1`; recusa `http(s)` externo, `localhost`, IPs internos, `file:`, path traversal e `data:` de tipo errado.
  - `prepararOpcoesRender`: valida `characters[].image`, `scenes[].imageData`, `audioClips[].src`; limpa `background`/`skin`/`accentColor` não-hexadecimais; limita título (200), duração (1–1800s) e lista de clipes; descarta clipes de áudio sem `src`.
  - `resolverMidiasParaRender`: converte áudio local em `data:` URI somente se `temporaryMediaOwners` confirmar que o arquivo pertence ao usuário autenticado e o arquivo existir em `OUTPUT_DIR`, dentro do diretório e dentro do limite de 15 MB; imagem local é recusada.
- `server.js`: `POST /api/render` e `POST /api/render/jobs` agora passam por `prepararOpcoesRenderSeguras(req.body, req)` antes de renderizar/enfileirar. Erros de política retornam HTTP 400 com `sucesso: false`.
- Limpeza: ao remover áudio temporário expirado em `limparArquivosAntigos`, a entrada correspondente é removida de `temporaryMediaOwners`; se a geração de voz falhar, a entrada criada também é removida.

### 3.2 Cancelamento real do render (`render-service.js`)
- Portado de `64394d3`: `executarComCancelamento(executar, timeoutMs, { esperaCancelamentoMs, criarSinal })`:
  - cria `cancelSignal` via `makeCancelSignal()` do `@remotion/renderer` (injetável nos testes);
  - no timeout, marca `controle.cancelado`, chama `cancel()` e aguarda o encerramento da tarefa por até 30s antes de rejeitar com `erro.renderTimeout = true`;
  - `renderizarVideo` recebe `cancelSignal`/`controle`, aborta antes de `selectComposition`/`renderMedia` se já cancelado, passa `cancelSignal` ao `renderMedia` e remove o MP4 incompleto em caso de erro;
  - timeout continua não sendo repetido por `executarTentativasRender`.

### 3.3 Build do frontend (`vite.config.js`, `Dockerfile`, `scripts/verify-build.mjs`, `package.json`, `src/*.jsx`)
- `vite.config.js`: em `command === 'build'`, exige `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLIC` (lidas de `.env*` e de `process.env`); sem elas o build falha com mensagem clara em vez de gerar bundle vazio.
- `src/App.jsx`, `src/AIConnections.jsx`, `src/CharacterCreator.jsx`, `src/AgentsPanel.jsx`: quando `VITE_VOICE_API_URL` não está definida, usam `window.location.origin` como fallback (permite o backend servindo o próprio frontend em produção/servidor único).
- `Dockerfile`: adicionados `ARG`/`ENV` de build `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC` e `VITE_VOICE_API_URL` antes de `npm run build` (nenhum segredo é passado).
- `package.json`: versão `2.1.0` (alinha com `/api/status`) e script `verify:build`.
- `scripts/verify-build.mjs`: executa build Vite com valores públicos fictícios em diretório temporário e verifica presença de `createRoot(`, `Entrar na conta`, `Equipe IA`, `Meus vídeos`, URL do Supabase e URL do backend no bundle, além do tamanho mínimo do bundle principal.

### 3.4 Robustez do backend (`server.js`)
- Startup não bloqueia mais no `recuperarFilaPersistida()`: `app.listen` ocorre primeiro e a recuperação roda em segundo plano (com aviso após 15s se ainda estiver em andamento). Antes, com Supabase lento/inalcançável, o servidor nem subia e o health check `/api/status` ficava indisponível.
- Middleware final para `/api/*` inexistente retorna `404` JSON (`{ sucesso: false, mensagem: ... }`) em vez do HTML da SPA.
- Fallback da SPA (`app.get('*')`) retorna `503` JSON se `dist/index.html` não existir, com orientação para compilar com as variáveis `VITE_*`.
- Error handler do Express retorna JSON para erros de CORS (403) e demais erros (status do erro ou 500), em vez da página HTML padrão.

### 3.5 Testes adicionados
- `tests/media-policy.test.js` (5 testes): aceitação de `data:`/áudio local, recusa de URLs externas/internas/`file:`/traversal/`data:` inválido, sanitização de campos que chegam ao Chromium, conversão de áudio local do próprio usuário em `data:` URI, recusa de áudio de outro usuário/imagem local/arquivo ausente.
- `tests/render-cancel.test.js` (3 testes): retorno normal antes do timeout; cancelamento + espera de encerramento + `renderTimeout` no timeout; limite máximo de espera do cancelamento.
- `tests/backend-http.test.js` (2 testes): sobe o servidor real em porta livre e valida `/api/status` (versão 2.1.0, `authVozRenderAtiva`, `corsRestrito`, `totalAgentes: 12`, fila), `/api/agentes` (12 agentes), respostas 401/404 JSON em rotas protegidas/inexistentes e CORS permitido/negado com JSON 403.

---

## 4. Evidências de verificação local

Executado em 2026-12-28, neste workspace (Node v24.24.0, npm 11.12.1):

| Verificação | Resultado |
|---|---|
| `npm test` | **26/26 passando** (8,9s) |
| `node --test tests/backend-http.test.js` | 2/2 passando |
| `npm run verify:build` | Passou: `index-*.js` ~2,15 MB com `createRoot(`, telas, Supabase e backend embutidos (após integração da PR #3, que adiciona Three.js e aumenta o bundle) |
| `vite build` sem `VITE_SUPABASE_*` | Falha com código 1 e mensagem `Build interrompido: variáveis obrigatórias ausentes: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLIC` |
| `node --check` | OK em `server.js`, `render-service.js`, `server/mediaPolicy.js`, `server/renderPersistence.js`, `agents/*.js`, `scripts/verify-build.mjs` |
| `git diff --check` | Sem erros de whitespace |
| `git merge-tree` PR #3 / PR #4 | Sem conflitos; PR #4 já contida em `audit-pr4` |

Observação: `node --check` não se aplica a arquivos `.jsx` (sintaxe JSX não é reconhecida pelo Node puro); a validação dos `.jsx` é feita pelo build Vite (`verify:build`) e pela checagem de sintaxe de produção do Vite.

---

## 5. O que está concluído, parcial ou pendente/bloqueado

### Concluído e verificado localmente
- Branch de integração com `origin/main` + `audit-pr4` + PR #3; PR #4 confirmada contida; `render.yaml` revisado mantendo `Opradodigital`.
- Política de mídia (`mediaPolicy.js`) aplicada nas rotas de render ponta a ponta (payload) e testada.
- Cancelamento real do `renderMedia` por timeout com espera limitada, testado com sinal simulado.
- Build falha de forma explícita sem variáveis obrigatórias; `verify:build` comprova o bundle completo com variáveis.
- Startup não bloqueante, 404/erros JSON para API/CORS/SPA ausente, limpeza de `temporaryMediaOwners`.
- 26 testes automatizados passando.

### Parcial (implementação existe; validação real pendente)
- **Renderização MP4 real (Remotion + Chromium + FFmpeg):** código e fila persistente prontos/testados com stubs; não foi possível executar render real neste ambiente (sem `ffmpeg`, `chromium`, `docker`).
- **Autenticação/Supabase/Storage:** rotas protegidas e persistência testadas com mocks/stubs; não testadas contra o projeto Supabase real nesta etapa.
- **Integração visual/deploy:** frontend compila e contém a aplicação, mas não foi validado em navegador/celular real nem nos deploys públicos.
- **Provedores de IA (incluindo Ollama):** código presente e testado localmente por contrato/mocks em etapas anteriores; sem teste com chaves/modelos reais aqui.
- **Personagens 3D (PR #3):** integrados e compilando; falta validação visual/WebGL em dispositivo real.

### Pendente / bloqueado
- Push da branch `integracao/estudio-ia` e eventual abertura/atualização de PR (requer autorização; não feito).
- Merge das PRs #3 e #4 no GitHub e deploy autorizado.
- Configurar variáveis de build no Render (Docker) / Vercel / Cloudflare, incluindo `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC` e `VITE_VOICE_API_URL`; sem isso o build agora falha de propósito (em vez de publicar bundle vazio).
- Validar `/api/status`, `/api/agentes`, login e render MP4 real nos ambientes publicados após novo deploy.
- `supabase/schema.sql`: **não executado nem reexecutado nesta etapa**. Conforme informação anterior, o schema já foi aplicado; qualquer nova migração/ajuste de RLS/RPC deve ser avaliado antes de rodar.
- Testes de carga multiusuário, meta de 50 vídeos/dia, vídeos longos, geração de vídeo por IA e mixagem real de música/SFX continuam pendentes de produto/infraestrutura.

---

## 6. Riscos e observações para a próxima etapa

1. **Render Docker + Vite:** `npm run build` roda dentro do Dockerfile e precisa receber `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLIC` como build args (ou `ENV` antes do build) no painel/blueprint do Render. O `render.yaml` atual não declara `buildArgs` do Docker; verificar como o Render injeta essas variáveis ou migrar para configuração de runtime (ex.: `/config.js` gerado pelo servidor). Enquanto isso, o deploy pode falhar no build — o que é preferível ao bundle vazio, mas precisa ser resolvido antes de publicar.
2. **Vercel/Cloudflare:** precisam das mesmas variáveis `VITE_*` no build; bundles antigos em produção não serão corrigidos sem novo deploy autorizado.
3. **PR #3:** o merge foi automático sem conflitos textuais, mas a validação funcional (Three.js/WebGL no celular, imagem real no vídeo) só será confirmada em ambiente real.
4. **Cancelamento de render:** o timeout agora aguarda até 30s o encerramento após `cancel()`; se o Remotion não encerrar, o job é marcado com erro e a fila é liberada, mas o processo filho pode levar mais tempo — validar em container real com Chromium.
5. **`server.js`:** o fallback de `VITE_VOICE_API_URL` para `window.location.origin` faz os avisos de "não configurado" só aparecerem quando a chamada falha; se o frontend for hospedado separado do backend, configurar `VITE_VOICE_API_URL` no build.

---

## 7. Próximos passos sugeridos (em ordem)

1. Revisar o diff da branch `integracao/estudio-ia` e autorizar push/PR.
2. Resolver a injeção de `VITE_*` no build Docker do Render (ou configuração de runtime) e configurar Vercel/Cloudflare.
3. Em ambiente com Docker/FFmpeg/Chromium e credenciais de staging: rodar `npm ci`, `npm test`, `npm run verify:build`, subir o servidor e validar login, fila, render MP4 real e biblioteca/Storage.
4. Validar visualmente a interface em celular e computador, incluindo o editor e a prévia 3D.
5. Só então planejar merge das PRs #3/#4, atualização da `main` e deploy autorizado.
