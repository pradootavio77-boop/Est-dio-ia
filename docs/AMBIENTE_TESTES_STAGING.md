# Guia de Ambiente de Testes (Staging) — Estúdio IA

Atualizado em: 2026-12-28
Branch de integração: `integracao/estudio-ia` (baseada em `origin/main` `7d52e49`)

Este guia reúne as evidências coletadas em modo somente leitura e os passos seguros para subir o ambiente de testes **sem alterar produção (`main`, `Opradodigital`, Supabase de produção ou Worker ativo)**.

---

## 1. GitHub — Pull Request em modo Draft

- A branch `integracao/estudio-ia` já está publicada em `origin/integracao/estudio-ia` (commit base analisado: `1158ba3`, 18 commits à frente de `origin/main` `7d52e49`).
- A CLI `gh` neste ambiente não está autenticada (`gh auth status`: não logado; sem `GH_TOKEN`). Por isso a PR Draft não pôde ser aberta automaticamente.
- Abra manualmente em modo **Draft** (sem fazer merge):
  `https://github.com/pradootavio77-boop/Est-dio-ia/compare/main...integracao/estudio-ia?expand=1`
- Título sugerido: `Draft: Integração Estúdio IA v2.1.0 (audit-pr4 + PR #3 + correções)`
- **Não faça merge** antes de concluir os testes em staging e reconciliar `render.yaml` / variáveis de build.

---

## 2. Vercel — Diagnóstico dos 23 projetos e Preview

### Achado crítico
Existem **23 projetos Vercel** (`sites-pradoz`) conectados ao mesmo repositório `pradootavio77-boop/Est-dio-ia`:
- Em `main` (`7d52e49`): 12 tiveram sucesso (`est-dio-ia`, `opradodigital`, `geradordeanimacao` etc.) e 11 falharam com `Deployment rate limited — retry in 24 hours.`
- Em PR #3 (`c0b2624`): 22 falharam por rate limit (`Deployment rate limited`), 1 sucesso.
- Em PR #4 (`0248543`): 23/23 sucesso (mas os previews estão protegidos por `Vercel Authentication`).
- Em `integracao/estudio-ia` (`1158ba3`): 23/23 falharam com `Deployment has failed`.
  - Comando para ver o log exato (exige login na Vercel CLI):
    `npx vercel inspect dpl_7BEqcoVLDTJJAPWJM3SwmjfXSRgK --logs`
  - Hipótese principal (não confirmada sem log): `vite.config.js` agora interrompe o build de propósito quando `VITE_SUPABASE_URL` ou `VITE_SUPABASE_PUBLIC` estão ausentes no ambiente **Preview**.

### Ações recomendadas (sem mexer em produção)
1. Desconectar ou remover os projetos duplicados sobrando na Vercel (manter apenas 1 projeto principal, ex.: `est-dio-ia`), para parar de estourar o limite diário de builds do plano gratuito.
2. No projeto mantido, em **Settings → Environment Variables**, configurar para **Preview** (usando o projeto Supabase de staging e a URL do Render de staging):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLIC`
   - `VITE_VOICE_API_URL` (URL do `estudio-ia-staging` no Render, ex.: `https://estudio-ia-staging.onrender.com`)
3. Não usar `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLIC` de produção em preview se for fazer testes de escrita.
4. Após salvar, acionar **Redeploy** da branch `integracao/estudio-ia`.

---

## 3. Render — Serviço separado `estudio-ia-staging`

- O serviço de produção `Opradodigital` (`https://opradodigital.onrender.com`) **não deve ser alterado** e continua em `render.yaml` (`branch: main`, rodando `2.0.0`).
- Foi criado o arquivo separado [`render.staging.yaml`](../render.staging.yaml) para criar um serviço independente:
  - Nome: `estudio-ia-staging`
  - Branch: `integracao/estudio-ia`
  - Runtime: Docker (`Dockerfile`)
  - Plano: `free` (para validar `/api/status`, auth, agentes e fila; não ativar plano pago sem autorização)
  - Health check: `/api/status`
- Não há CLI, API ou OAuth do Render conectados neste ambiente; a criação precisa ser feita no painel do Render.

### Variáveis a preencher manualmente no Render (staging)
- Frontend (incorporadas no build Docker):
  - `VITE_SUPABASE_URL` (projeto de staging)
  - `VITE_SUPABASE_PUBLIC` (chave anon/publicável de staging)
  - `VITE_VOICE_API_URL` (URL do próprio `estudio-ia-staging`)
- Backend (nunca copiar segredos de produção):
  - `SUPABASE_URL` (projeto de staging)
  - `SUPABASE_SERVICE_ROLE_KEY` (service role de staging)
  - `AI_ENCRYPTION` (nova chave hex de 64 caracteres gerada só para staging)
  - `ALLOWED_ORIGINS` (URL exata do Preview da Vercel, sem `*`)
  - `SUPABASE_VIDEO_BUCKET=videos-finais`
- Opcionais: `OLLAMA_BASE_URL`, `OLLAMA_DEFAULT_MODEL`.

### Verificação de Docker, Chromium e FFmpeg
A rota `GET /api/status` agora inclui o objeto `runtime` (somente booleanos e versão do Node, sem segredos nem caminhos do servidor):
```json
"runtime": {
  "node": "v22.x.x",
  "ffmpegDisponivel": true,
  "chromiumDisponivel": true,
  "chromiumConfigurado": true
}
```
Após o deploy de staging, confira `versao: "2.1.0"`, `totalAgentes: 12`, `corsRestrito: true` e `runtime.ffmpegDisponivel === true && runtime.chromiumDisponivel === true`.

---

## 4. Supabase — Staging

- O projeto atual em produção é o `odjgaosbuuykqnsveiup`.
- O check-run `Supabase Preview` no GitHub confirma:
  - Em `main`: `success`.
  - Em todas as branches/PRs (`PR#2`, `PR#3`, `PR#4`, `PR#5`, `audit-pr4`, `claude`, `integracao/estudio-ia`): `skipped` — *"Creating a new preview branch per PR is disabled"* / *"This git branch is not associated with any Supabase Branch"*.
- **Não foi encontrado projeto de staging.**
- **Não habilite Supabase Branching se exigir plano pago** sem autorização expressa. A alternativa gratuita mais simples é criar um **segundo projeto gratuito** no painel do Supabase (ex.: `estudio-ia-staging`).
- O que será necessário no projeto de staging (quando autorizado):
  1. Aplicar `supabase/schema.sql` **apenas no projeto de staging** (nunca reexecutar em produção).
  2. Confirmar bucket privado `videos-finais`.
  3. Confirmar RLS ativo nas 6 tabelas e RPCs `claim_render_job` / `complete_render_job` restritas a `service_role`.
  4. Criar duas contas de teste (A e B) para validar isolamento de personagens, projetos, `agent_runs`, `render_jobs`, `videos_finais` e Storage.

---

## 5. Cloudflare — Worker `pradodigital` (somente leitura)

### Evidências confirmadas
- Worker **existe e está ativo** em `https://pradodigital.prado-otavio77.workers.dev/` (HTTP 200, `server: cloudflare`).
- Conta Cloudflare (extraída dos check-runs públicos do GitHub): `3947e882209d9b94fabad71e054067f2`.
- **Por que o frontend do Worker está quebrado:**
  - `main` (`7d52e49`) teve build **aprovado** (`8e409607-34a9-419b-a945-b69c86dd9a99`, Version ID `f72b0603-4292-4f4f-9f14-265bdedbe0a9`).
  - Porém, o bundle publicado `assets/index-CiFlyT6z.js` (229.263 bytes) termina com `Error("Configurações do Supabase não encontradas.")` e não contém `supabase.co` nem `opradodigital`: foi compilado **sem** `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLIC`.
  - `/api/status` no Worker devolve HTML (fallback SPA), não JSON — não há proxy de API configurado.
- **Por que o preview da PR #4 falhou:**
  - Build da PR #4 (`0248543`): `29806037-d045-48d7-a35e-03d350e292ec` — `failure` (`Not deployed`).
  - **Não é um problema do código da PR #4.** Todas as branches fora da `main` falham no Cloudflare Workers Builds (`PR#2`, `PR#3`, `PR#4`, `PR#5`, `audit-pr4`, `claude`, `integracao/estudio-ia` Build `7be5db17-d412-474d-9f5f-5a296760f8e4`), inclusive a PR #5 (`b428ff5`) que alterou apenas `render.yaml`.
  - Isso indica falha de configuração do Workers Builds para builds de preview (ex.: ausência de `wrangler.toml`/`wrangler.jsonc` ou permissão/comando de preview). O log exato fica atrás de login no painel da Cloudflare:
    `https://dash.cloudflare.com/3947e882209d9b94fabad71e054067f2/workers/services/view/pradodigital/production/builds/29806037-d045-48d7-a35e-03d350e292ec`
- Nenhum Worker foi publicado ou alterado.
