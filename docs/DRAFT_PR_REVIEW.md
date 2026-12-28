# Revisão da Draft PR — `integracao/estudio-ia` → `main`

**Link para abrir a Draft PR (sem fazer merge):**
`https://github.com/pradootavio77-boop/Est-dio-ia/compare/main...integracao/estudio-ia?expand=1`

**Bloqueio atual:** `gh` CLI não está autenticado neste ambiente (`gh auth status`: não logado; sem `GH_TOKEN`). Além disso, o commit `033ee4d` (e o commit desta etapa) estão apenas locais e ainda não foram enviados ao remoto (`origin/integracao/estudio-ia` segue em `1158ba3`).

---

## Título sugerido

`Draft: Integração Estúdio IA v2.1.0 (audit-pr4 + PR #3 + staging + correções)`

## Corpo sugerido para a PR

```markdown
## Resumo
Reúne o trabalho existente em uma única branch de integração (`integracao/estudio-ia`), baseada em `origin/main` (`7d52e49`), preservando o `render.yaml` da PR #5 (`Opradodigital`):

- Incorpora `audit-pr4` (incluindo base da PR #4, fila persistente, Storage privado, schema Supabase e correção dos timers dos agentes).
- Incorpora a PR #3 (ficha de consistência de personagens, imagem real no vídeo e prévia 3D Three.js).
- Recupera da branch do Claude (`64394d3`) a política de mídia (`server/mediaPolicy.js`) e o cancelamento real no timeout (`makeCancelSignal`).
- Corrige o build do Vite para falhar quando `VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLIC` estão ausentes (evitando publicar bundle vazio/quebrado).
- Melhora editor de cenas, biblioteca (deduplicação/downloads/`blob:`), limpeza de áudios temporários, seletor de estilo visual e IA real nos agentes híbridos (Avatar, Mundo, Cinema, Vision).
- Centraliza tratamento de erros HTML/não-JSON e validação de mídia em `src/apiUtils.js`.
- Adiciona diagnóstico seguro de runtime (`node`, FFmpeg, Chromium) em `GET /api/status`.
- Adiciona blueprint separado de staging (`render.staging.yaml`) e guias de teste, sem alterar `Opradodigital` nem executar SQL em produção.

## Não incluído / não alterado
- Nenhum SQL executado em produção.
- `render.yaml` (`Opradodigital`, `branch: main`) preservado.
- Nenhum deploy, exclusão de projeto Vercel ou alteração de Worker Cloudflare.

## Atenção ANTES do merge na `main`
- [ ] Reconciliar `render.yaml` (incluir `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC` e `VITE_VOICE_API_URL` com `sync: false` para que o Docker build não falhe).
- [ ] Limpar projetos duplicados na Vercel e configurar variáveis `VITE_*` em **Preview**.
- [ ] Corrigir **Build Variables** e preview builds no Cloudflare Worker `pradodigital` (ou desconectar o Worker se não for usado).
- [ ] Validar `estudio-ia-staging` no Render (`/api/status` com `versao: "2.1.0"`, `runtime.ffmpegDisponivel: true`, `runtime.chromiumDisponivel: true`, `corsRestrito: true`).
- [ ] Validar login real, RLS, Storage, 12 agentes, editor, biblioteca e render MP4 em staging isolado.
- [ ] Fechar ou atualizar as PRs #3 e #4 após revisão (não fazer merge duplicado).

## Verificações locais executadas
- `npm test` (ver seção de testes no `STATUS_DO_PROJETO.md`)
- `npm run verify:build`
- `node --check` nos módulos do servidor
- `git diff --check`
- E2E real com Supabase em memória e render MP4 H.264/AAC (executado anteriormente em `b902a16`, opt-in)
```

## Commits incluídos (`origin/main..HEAD` até `033ee4d`)

19 commits à frente de `origin/main` (`7d52e49`):
- Somente local (ainda sem push): `033ee4d` (e o commit de documentação desta etapa).
- Já em `origin/integracao/estudio-ia`: `c0b2624`, `0248543`, `502e6ce`, `4bb2d77`, `2db34c7`, `d3e6d1d`, `a33db02`, `a812be2`, `61321a6`, `900f5bf`, `8c5278c`, `2c78fcd`, `05b0d4b`, `52eace7`, `c19cde7`, `fa5ccdc`, `b902a16`, `1158ba3`.
