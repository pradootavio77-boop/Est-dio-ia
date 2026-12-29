# Guia de Ambiente de Testes (Staging) — Estúdio IA

Atualizado em: 2026-12-28
Branch de integração: `integracao/estudio-ia` (baseada em `origin/main` `7d52e49`)

Este guia reúne as evidências coletadas em modo somente leitura e os passos seguros para subir o ambiente de testes **sem alterar produção (`main`, `Opradodigital`, Supabase de produção ou Worker ativo)**.

---

## 1. GitHub — Situação da branch e Draft PR

- `origin/main`: `7d52e49` (PR #5 integrada).
- `origin/integracao/estudio-ia`: `1158ba3` (**18 commits** à frente de `origin/main`).
- Commit local `033ee4d` (`Prepara blueprint de staging, diagnostico de runtime e guia de testes`): **ainda somente local** (e o commit de documentação desta etapa também fica somente local). No total, **19 commits** à frente de `origin/main` até `033ee4d`.
- A CLI `gh` neste ambiente não está autenticada (`gh auth status`: não logado; sem `GH_TOKEN`).
- Nenhuma operação de push, merge ou alteração na `main` foi executada.
- Link e texto completo para revisão/abertura da Draft PR: [`docs/DRAFT_PR_REVIEW.md`](DRAFT_PR_REVIEW.md).
  `https://github.com/pradootavio77-boop/Est-dio-ia/compare/main...integracao/estudio-ia?expand=1`

---

## 2. Vercel — Inventário completo dos 23 projetos (`sites-pradoz`)

**Todos os 23 projetos abaixo estão conectados ao repositório `pradootavio77-boop/Est-dio-ia`** (confirmado via status do GitHub e payload público do `vercel[bot]` na PR #4). Nenhum projeto foi excluído nem alterado.

| Projeto | `projectId` | `main` (`7d52e49`) | PR #3 (`c0b2624`) | PR #4 (`0248543`) | `1158ba3` | Deployment ID (`1158ba3`) | Classificação |
|---|---|---|---|---|---|---|---|
| `est-dio-ia` | `prj_wpYNOGnHnCOuqej4Txq5Zj5q7ZPB` | `success` | `success` | `success` | `build_fail` | `dpl_7BEqcoVLDTJJAPWJM3SwmjfXSRgK` | Candidato a **principal** (único que não sofreu rate limit na PR #3; confirmar dono de `est-dio-ia-green.vercel.app`) |
| `opradodigital` | `prj_aangUyjONJ1p3NBphdyAQYxAwa0n` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_5p6uTem51xUR2NHUUuPZwKFQ5ZVW` | Duplicado / domínio serve bundle quebrado `Bab2JBWj` |
| `___opradodigital___` | `prj_VFWuAlFATtURFB2DY2iKALAIL6mB` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_8YVtzC4sg4eSGrozGg8gQVUbpKJF` | Duplicado sem uso comprovado |
| `opradodigital_` | `prj_RkLoW0KhcOGlJE67ampwoierqCFz` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_C689TuQ2cpkErohJKzuw9dbz3KgC` | Duplicado sem uso comprovado |
| `opradodigital___` | `prj_Dh9rI0AvViLVG9n6QK0bmUuRzHex` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_58pNFjZzKPhsiz4SJz1D2nWRADfy` | Duplicado sem uso comprovado |
| `geradordeanimacao` | `prj_fu5KYMJQiqi0CQBQClfQqucAfZDY` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_Gg9YY6uBs9B2T7pasx3eRXfDgKHk` | Duplicado / domínio serve bundle quebrado `CiFlyT6z` |
| `gervideoanimacao` | `prj_vRjHWgmruZ1HndG8CZIAz1MFpBXn` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_GXR1YnhYVJ7FPtd2V4KYL8GCTrcH` | Duplicado / domínio serve bundle quebrado `CiFlyT6z` |
| `pradodigital_` | `prj_EwwzWoHpq4HkTUKslMz4kHgPvjjv` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_5pUkGhpXDAst18GYUMi76XUGxMTV` | Duplicado sem uso comprovado |
| `prado_digital__` | `prj_UGxKL8eBjKZSAas7UlJD9dZJh86i` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_8HJKcBoc577GdqxjLqSrJBc7oNkL` | Duplicado sem uso comprovado |
| `pradyzka__` | `prj_iYKH6ntyTDveQmKWNl3NpoJ78PJn` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_2gjURg93s7rJisqFBQ5FuYAjBvF2` | Duplicado sem uso comprovado |
| `pradyzka___` | `prj_QuYrStoJpScC7blbxppGiIhGVrkU` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_64mYsMXwsrQstVFQg6sGX1m4sEGR` | Duplicado sem uso comprovado |
| `zika1.0` | `prj_lSZmSzWwTpdFxB14Iq6QvhPWflCB` | `success` | `rate_limit` | `success` | `build_fail` | `dpl_6mLox2HPibZmKJbzmcD8Esowpgu1` | Duplicado / `zika10.vercel.app` serve bundle quebrado `Bab2JBWj` |
| `est-dio-ia-g6rh` | `prj_tJG4DB4azmRZfl6VdRn8PTkHfAiz` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_4s1GVPdzq6d9aAg5vNksFM9acrH3` | Duplicado / domínio serve legado `63OgcZeK` (499 KB) |
| `est-dio-ia-tize` | `prj_MuLp7z65B8jEnje0sOkGDPTGxxPH` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_2yL3sAee6VzCtHoLAY9RYGYMiLYZ` | Duplicado / domínio serve legado `63OgcZeK` (499 KB) |
| `digitalpraydo` | `prj_SOOm55ctvAaaHKmORjwSCTZPx6bW` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_Hn5C1m3yh7iBPB8d2eBhDCxYtCpJ` | Duplicado sem uso comprovado |
| `najaosksnakaodm` | `prj_YmSXQ6a41J7Pb2GAAdKk3AuktYue` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_D7vz3VEcT1tCUWTgTfkFkXWsFeLf` | Duplicado sem uso comprovado |
| `prado_digital` | `prj_Fc5WfNAghXC7BPvf4VHbvExoN10a` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_2VzFKYtt8NKEa41n5uocKH6JihqN` | Duplicado sem uso comprovado |
| `prado_digital_` | `prj_VxQMbhBu82lsI9faOF1LkX9su1Oy` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_75pvynmqeJq2doA2kVXzfTuKB1ji` | Duplicado sem uso comprovado |
| `pradyzadigital` | `prj_7tC2wcs9NY4YZT9XQQv7Fh1NOUbH` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_9BwmSo4WFypDAgaowQT2UaiNJNMo` | Duplicado sem uso comprovado |
| `pradyzadigital____________` | `prj_hxktCgWyXNlICekAAerqg9FT4MQh` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_GnGh9Qt7yUqCV24NEk3xM5wFHXAC` | Duplicado sem uso comprovado |
| `pradyzka` | `prj_prdwOgduQAuc4r22ciCFCR3iG0Cx` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_J3nnFEjRhUjn2doeiheaLUDz8oA3` | Duplicado sem uso comprovado |
| `pradyzka_` | `prj_yrv1bj4Ui0dfRjVNiwxhwfw5d2GD` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_DBpmG5uEk8v6iuL9p5Mb3BfMsTzR` | Duplicado sem uso comprovado |
| `pradyzka_____` | `prj_IXcrDZssdBSoBRpGlVEAA5vRdaKU` | `rate_limit` | `rate_limit` | `success` | `build_fail` | `dpl_4oBa2kTGLdpKkkDKizioMPCT67hi` | Duplicado sem uso comprovado |

### Sondagem pública de domínios (somente leitura)
- `https://est-dio-ia-green.vercel.app` → `index-EOYy7aOn.js` (1.494.387 bytes) — **único frontend funcional antigo localizado** (com `supabase.co` e `opradodigital.onrender.com`, ainda sem agentes/fila/biblioteca remota).
- `https://est-dio-ia.vercel.app`, `est-dio-ia-g6rh.vercel.app`, `est-dio-ia-tize.vercel.app` → `index-63OgcZeK.js` (498.963 bytes) — versão legada sem `supabase.co` nem `opradodigital.onrender.com`.
- `https://opradodigital.vercel.app`, `zika10.vercel.app` → `index-Bab2JBWj.js` (229.648 bytes) — bundle quebrado (`Configurações do Supabase`).
- `https://geradordeanimacao.vercel.app`, `gervideoanimacao.vercel.app` → `index-CiFlyT6z.js` (229.263 bytes) — bundle quebrado sem `VITE_*`.
- Previews da PR #4 (`est-dio-ia-git-etapa-5-...`) → `Protected by Vercel Authentication`.

### Investigação do erro de build de `1158ba3`
- Em `main` (`7d52e49`), 12 projetos passaram e 11 sofreram `Deployment rate limited — retry in 24 hours.`
- Em `integracao/estudio-ia` (`1158ba3`), **todos os 23** retornaram `Deployment has failed` (erro de build, não rate limit).
- Verificação local: `npm install --dry-run` (sem `--legacy-peer-deps`) passou (`up to date`), e `npm run verify:build` passa quando `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLIC` estão definidas.
- **Hipótese principal (confirmar no log privado):** `vite.config.js` (commit `2c78fcd`) agora interrompe o build de propósito quando `VITE_SUPABASE_URL` ou `VITE_SUPABASE_PUBLIC` estão ausentes no ambiente **Preview**.
- Comando para confirmar o log real (requer login na Vercel CLI):
  `npx vercel inspect dpl_7BEqcoVLDTJJAPWJM3SwmjfXSRgK --logs`

### Configuração correta para Preview (após autorização)
1. Confirmar no painel qual projeto detém `est-dio-ia-green.vercel.app` (`est-dio-ia` é o principal candidato) e **só então** autorizar desconectar/remover os 22 duplicados para eliminar o `rate_limit`.
2. No projeto mantido, em **Settings → Environment Variables → Preview**, definir (apontando para **staging**, não produção):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLIC`
   - `VITE_VOICE_API_URL` (URL do `estudio-ia-staging` no Render)
3. Nunca colocar `SUPABASE_SERVICE_ROLE_KEY` ou `AI_ENCRYPTION` na Vercel.
4. Acionar Redeploy apenas da branch `integracao/estudio-ia`.

---

## 3. Cloudflare — Worker `pradodigital` (somente leitura)

### Evidências confirmadas
- Worker **existe e está ativo** em `https://pradodigital.prado-otavio77.workers.dev/` (HTTP 200, `server: cloudflare`).
- Conta Cloudflare: `3947e882209d9b94fabad71e054067f2`.
- Histórico público de builds (GitHub check-runs):
  - `main` (`7d52e49`): **success** (Build `8e409607-34a9-419b-a945-b69c86dd9a99`, Version `f72b0603-4292-4f4f-9f14-265bdedbe0a9`).
  - **Todas as 7 branches/PRs fora de `main` falharam**:
    - PR #1 (`712154b`): Build `273562de-4313-4f38-a6ec-878fb74a33e8` — `failure`
    - PR #2 (`5a8b07c`): Build `bd5efad2-9c7e-4622-b64d-97ded51dcd74` — `failure`
    - PR #3 (`c0b2624`): Build `497615c1-8cfa-4d9e-a632-42ed30eafdbb` — `failure`
    - PR #4 (`0248543`): Build `29806037-d045-48d7-a35e-03d350e292ec` — `failure`
    - PR #5 (`b428ff5`, só `render.yaml`): Build `4249fc9b-ef34-451a-a208-5f21ef57fe50` — `failure`
    - `audit-pr4` (`a33db02`): Build `57b8b92e-9f97-4155-ac98-1ee09916f1f2` — `failure`
    - `integracao/estudio-ia` (`1158ba3`): Build `7be5db17-d412-474d-9f5f-5a296760f8e4` — `failure`

### Por que o build não recebeu `VITE_*` e por que previews falham
1. **Build Variables vs Runtime Variables:** no Cloudflare Workers Builds, variáveis de runtime (*Settings → Variables and Secrets*) **não** ficam disponíveis durante `npm run build` (`vite build`). Só **Build Variables** (*Settings → Builds → Variables and secrets*) são injetadas no Vite.
2. **Sem `wrangler.jsonc`/`wrangler.toml`:** o repositório não tem configuração do Wrangler; por isso o upload de versões/previews em branches não-`main` depende totalmente do painel (e falha sistematicamente em todas as PRs, inclusive PR #1 e PR #5).
3. **Sem proxy de API:** `/api/status` no Worker devolve HTML da SPA; o Worker serve só arquivos estáticos.

### Correção preparada (INATIVA — nada foi publicado)
- Foi criado o template **inativo** [`wrangler.example.jsonc`](../wrangler.example.jsonc) (ignorado pelo Wrangler/Cloudflare).
- Para ativar futuramente (somente após autorização):
  1. Copiar `wrangler.example.jsonc` para `wrangler.jsonc`.
  2. No painel Cloudflare → Worker `pradodigital` → **Settings → Builds → Variables and secrets**, adicionar como **Build Variables** (não Runtime): `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC` e `VITE_VOICE_API_URL`.
  3. Conferir o comando de preview (*Non-production branch build command*) para usar `npx wrangler versions upload` após `npm run build`, ou desativar o Workers Builds se a Vercel já for o frontend oficial.
  4. Inspecionar o log privado do build da PR #4 para confirmar o erro exato:
     `https://dash.cloudflare.com/3947e882209d9b94fabad71e054067f2/workers/services/view/pradodigital/production/builds/29806037-d045-48d7-a35e-03d350e292ec`

---

## 4. Supabase — Staging isolado (sem SQL em produção)

- Produção atual: projeto `odjgaosbuuykqnsveiup`.
- Check-run `Supabase Preview`: `success` em `main`; `skipped` em todas as PRs/branches (*"Creating a new preview branch per PR is disabled"* / *"This git branch is not associated with any Supabase Branch"*).
- **Recomendação gratuita (evita custo de Branching):** criar um **segundo projeto gratuito** no painel do Supabase chamado `estudio-ia-staging` (sem habilitar Supabase Branching pago).
- **Garantia de isolamento:**
  - URLs e chaves (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) completamente distintas de produção.
  - Nova `AI_ENCRYPTION` (hex de 64 caracteres) exclusiva de staging.
  - Aplicar [`supabase/schema.sql`](../supabase/schema.sql) **somente no projeto de staging** (nunca reexecutar em produção).
  - Conferir no staging (a partir do schema lido apenas como referência):
    - 6 tabelas com RLS: `personagens`, `projetos`, `ai_connections`, `agent_runs`, `render_jobs`, `videos_finais`.
    - 2 RPCs restritas a `service_role`: `claim_render_job`, `complete_render_job`.
    - Bucket privado: `videos-finais`.
  - Criar duas contas de teste (A e B) com senhas digitadas pelo usuário (nunca no chat) para validar isolamento/RLS/Storage.

---

## 5. Render — Revisão de `render.staging.yaml`

- O serviço de produção `Opradodigital` (`https://opradodigital.onrender.com`, `render.yaml`, `branch: main`, rodando `2.0.0`) **não foi alterado**.
- [`render.staging.yaml`](../render.staging.yaml) foi revisado e **validado automaticamente** contra `Dockerfile`, `render.yaml` e todas as variáveis `process.env.*` / `import.meta.env.*` do código:
  - Nome distinto: `estudio-ia-staging` (nunca `Opradodigital`).
  - Branch: `integracao/estudio-ia` (nunca `main`).
  - Runtime: `docker`, `dockerfilePath: ./Dockerfile`, `plan: free`, `region: ohio`, `healthCheckPath: /api/status`.
  - **16 chaves obrigatórias presentes**; todas as **7 chaves sensíveis ou específicas de ambiente** estão com `sync: false` (sem valores no repositório):
    `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC`, `VITE_VOICE_API_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_ENCRYPTION`, `ALLOWED_ORIGINS`.
  - Os 3 `ARG` do `Dockerfile` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC`, `VITE_VOICE_API_URL`) batem exatamente com o blueprint.
  - Variáveis opcionais já possuem defaults no código (`MAX_AGENT_AI_CALLS=8`, `AGENT_TIMEOUT_MS=90000`, `AGENT_MAX_RETRIES=2`, `OUTPUT_DIR=./out`, `RENDER_WORKER_ID`, `OLLAMA_API_KEY`) e ficaram documentadas comentadas.
- Após criar `estudio-ia-staging` no painel do Render (plano `free`, sem custos), validar:
  `GET https://<staging>.onrender.com/api/status` → `versao: "2.1.0"`, `totalAgentes: 12`, `corsRestrito: true`, `runtime.ffmpegDisponivel: true`, `runtime.chromiumDisponivel: true`.
- Lembrete: plano `free` (512 MB RAM, dorme por inatividade) é suficiente para validar status, auth, agentes e fila, mas pode ser limitado para renders 1080p longos. Não ativar plano pago sem autorização.

---

## Atualização — Preparação Staging para `motion-studio/evolucao` (2026-12-28)

Alinhamento local do ambiente de staging à branch `motion-studio/evolucao` (commit base `22aa13e22bd3f2709c9728e753a552932a15d39c`), **sem push, merge, deploy, SQL em produção ou contratação de serviços pagos**.

### 1. Problemas encontrados na auditoria
- `render.staging.yaml` apontava para a branch antiga `integracao/estudio-ia` em vez de `motion-studio/evolucao`.
- `render.staging.yaml` e `.env.example` não documentavam as variáveis novas das Fases 3–5 (`RENDER_WORKERS`, `RENDER_QUOTA_DAILY_TOTAL`, `RENDER_QUOTA_DAILY_3D`, `PIPER_BIN`, `PIPER_MODEL`).
- `SUPABASE_VIDEO_BUCKET=videos-finais` coincide em nome com produção: **o isolamento real depende obrigatoriamente de criar um projeto Supabase separado (`estudio-ia-staging`)** e preencher `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` exclusivos.
- O plano `free` do Render (512 MB RAM) é suficiente para validar `/api/status`, autenticação, agentes, fila, cotas e fallback de IA/TTS, mas **não garante renders 1080p 3D WebGL (`gl: 'swangle'`)** — que exigem >= 2 GB RAM (ou worker dedicado local/externo).

### 2. Correções locais aplicadas
- `render.staging.yaml`: atualizado para `branch: motion-studio/evolucao`, adicionadas `RENDER_WORKERS: "1"`, `RENDER_QUOTA_DAILY_TOTAL: "60"`, `RENDER_QUOTA_DAILY_3D: "12"` e `PIPER_BIN`/`PIPER_MODEL` opcionais (comentadas), preservando `sync: false` em todos os segredos e `render.yaml` (`Opradodigital`, `main`) intacto.
- `.env.example`: documentadas as mesmas variáveis das Fases 3–5 (sem valores reais).
- `tests/staging-config.test.js`: 4 testes automatizados validando isolamento entre `render.staging.yaml` e `render.yaml`, ausência de segredos/URLs de produção, `Dockerfile`, `vercel.json` e `.env.example`.

### 3. Variáveis necessárias no staging (sem valores secretos)
- **Render staging (`estudio-ia-staging`):** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_ENCRYPTION`, `ALLOWED_ORIGINS` (URL exata do Preview Vercel), `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC`, `VITE_VOICE_API_URL` (URL do próprio `estudio-ia-staging`), `RENDER_WORKERS`, `RENDER_QUOTA_DAILY_TOTAL`, `RENDER_QUOTA_DAILY_3D` e opcionais `OLLAMA_BASE_URL`, `OLLAMA_DEFAULT_MODEL`, `PIPER_BIN`, `PIPER_MODEL`.
- **Vercel Preview (staging):** somente públicas — `VITE_SUPABASE_URL` (staging), `VITE_SUPABASE_PUBLIC` (anon key de staging) e `VITE_VOICE_API_URL` (`https://<estudio-ia-staging>.onrender.com`). **Nunca colocar `SUPABASE_SERVICE_ROLE_KEY` ou `AI_ENCRYPTION` na Vercel.**

### 4. Como publicar o staging futuramente (quando autorizado)
1. Criar projeto gratuito separado `estudio-ia-staging` no Supabase e aplicar `supabase/schema.sql` **apenas nesse projeto**.
2. Autorizar `git push` da branch `motion-studio/evolucao` para o GitHub.
3. Criar o serviço Web Service `estudio-ia-staging` no Render apontando para `render.staging.yaml` (branch `motion-studio/evolucao`, plano `free`) e preencher as variáveis `sync: false`.
4. Limpar projetos duplicados na Vercel (manter 1 principal) e configurar as 3 variáveis `VITE_*` apenas no escopo **Preview**.
5. Validar `GET /api/status` (`versao: "2.1.0"`, `runtime.ffmpegDisponivel: true`, `runtime.chromiumDisponivel: true`, `corsRestrito: true`), login com duas contas de teste, RLS, EdgeTTS PT-BR, fallback IA/TTS e exclusão na biblioteca.
6. Manter o Worker Cloudflare `pradodigital` desconectado/inativo até que seja autorizada a correção com Build Variables.

---

## Roteiro Completo de Infraestrutura Real de Staging (2026-12-28)

Baseado no commit local `d0b791cbd84ab52d4d2fffea9be61b7a123ee497` (`motion-studio/evolucao`). **Nenhum projeto, serviço, SQL ou deploy foi executado.**

### 1. Supabase Exclusivo de Staging (somente no novo projeto!)
- **Criar projeto gratuito separado:** nome sugerido `estudio-ia-staging` (nunca usar o projeto de produção `odjgaosbuuykqnsveiup` nem Branching pago).
- **Aplicar `supabase/schema.sql` manualmente no SQL Editor DO PROJETO DE STAGING** (conferir o Project Ref no topo antes de rodar). O schema cria:
  - **6 tabelas com RLS habilitado:**
    1. `public.personagens` (`select/insert/update/delete_own`)
    2. `public.projetos` (`select/insert/update/delete_own`)
    3. `public.ai_connections` (**RLS sem políticas de cliente** — leitura/escrita apenas via `service_role` no backend para proteger chaves cifradas)
    4. `public.agent_runs` (`select_own`)
    5. `public.render_jobs` (`select_own`)
    6. `public.videos_finais` (`select_own`)
  - **3 funções/RPCs:** `estudio_definir_atualizado_em()`, `claim_render_job(...)` e `complete_render_job(...)` (uso restrito a `service_role`).
  - **Storage privado:** bucket `videos-finais` (`public: false`, limite `2147483648` bytes / 2 GB, MIME `video/mp4`) com política `videos_finais_storage_select_own` filtrando por `(storage.foldername(name))[1] = auth.uid()::text`.
- **Autenticação (Auth):** habilitar provedor `Email`, definir **Site URL** para a URL de Preview da Vercel e cadastrar 2 contas de teste distintas (A e B) para validar isolamento entre usuários.
- **Segurança:** gerar uma chave `AI_ENCRYPTION` **nova** (64 hex chars / 32 bytes) só para staging — nunca reutilizar a de produção.

### 2. Render — `render.staging.yaml` (Gratuito vs Pago)
- **Revisado e pronto:** `name: estudio-ia-staging`, `branch: motion-studio/evolucao`, `runtime: docker`, `dockerfilePath: ./Dockerfile`, `healthCheckPath: /api/status`, `PORT: "3000"`, `REMOTION_BROWSER_EXECUTABLE: /usr/bin/chromium`, `RENDER_WORKERS: "1"`, `RENDER_QUOTA_DAILY_TOTAL: "60"`, `RENDER_QUOTA_DAILY_3D: "12"`.
- **O que funciona no plano gratuito (`plan: free`, 512 MB RAM):**
  - `/api/status`, login/auth, RLS, agentes, fila, cotas HTTP `429`, `PATCH`/`DELETE` da biblioteca, fallback de IA (`POST /api/organizar-roteiro`) e fallback de TTS (`POST /api/voz`).
- **O que exigiria plano pago (`>= 2 GB RAM`):**
  - Renderizações 1080p longas e especialmente **3D WebGL (`gl: 'swangle'`)**, que consomem mais RAM/CPU e podem sofrer OOM no limite de 512 MB.
  - Operação 24/7 sem hibernação (cold start) e disco persistente para vídeos temporários.
  - Escala sustentada acima de ~60 vídeos/dia com múltiplos workers.

### 3. Vercel — Ambiente Preview (Frontend)
- Configurar **apenas no escopo `Preview`** (nunca sobrescrever `Production`):
  - `VITE_SUPABASE_URL` → URL do projeto **`estudio-ia-staging`** (conferir que o Project Ref é diferente de produção).
  - `VITE_SUPABASE_PUBLIC` → chave `anon` pública de **`estudio-ia-staging`**.
  - `VITE_VOICE_API_URL` → `https://<estudio-ia-staging>.onrender.com`.
- **Nunca adicionar na Vercel:** `SUPABASE_SERVICE_ROLE_KEY`, `AI_ENCRYPTION` ou chaves de provedores de IA.
- Conferir no painel que **somente 1 projeto principal** está ligado ao repositório (evita estourar limite diário com os 23 projetos duplicados).

### 4. Checklist de Segurança e Riscos de Configuração Incorreta
- **Risco crítico 1:** copiar `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` de produção para staging → expõe dados reais e mistura vídeos no mesmo bucket `videos-finais`.
- **Risco crítico 2:** deixar `ALLOWED_ORIGINS` vazio em staging → abre CORS (`*`). Preencher com a URL exata do Preview da Vercel.
- **Risco crítico 3:** colocar `VITE_VOICE_API_URL` apontando para `opradodigital.onrender.com` → frontend staging chamaria o backend antigo v2.0.0 de produção.
- **Risco crítico 4:** incluir chaves pagas de IA nos testes → usar somente chaves gratuitas/BYOK ou Ollama local (`permitirPagos: false` já é padrão em `POST /api/organizar-roteiro`).

### 5. Sequência Exata para Ativar o Staging com Segurança (após autorização)
1. **Supabase:** criar projeto gratuito `estudio-ia-staging` → conferir Project Ref → rodar `supabase/schema.sql` **somente lá** → criar contas de teste A e B.
2. **GitHub:** autorizar `git push origin motion-studio/evolucao`.
3. **Render:** criar Web Service `estudio-ia-staging` (branch `motion-studio/evolucao`, `render.staging.yaml`, `plan: free`) → preencher variáveis `sync: false` exclusivas de staging → gerar nova `AI_ENCRYPTION`.
4. **Vercel:** limpar duplicados → definir `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC` e `VITE_VOICE_API_URL` no escopo **Preview** apontando para staging.
5. **Render (`ALLOWED_ORIGINS`):** atualizar com a URL final do Preview Vercel.
6. **Validação real:** testar `GET /api/status` (`versao: "2.1.0"`, `ffmpegDisponivel: true`, `chromiumDisponivel: true`, `corsRestrito: true`), login A/B, RLS, biblioteca (`GET`/`PATCH`/`DELETE`), EdgeTTS PT-BR, fallback IA/TTS e responsividade no celular físico.
