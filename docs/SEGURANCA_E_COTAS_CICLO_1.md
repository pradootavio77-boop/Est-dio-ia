# Ciclo 1 — Segurança de Rotas, Rate Limit e Persistência de Cotas

Este documento resume as proteções locais adicionadas no **Ciclo 1** na branch `motion-studio/evolucao`.

## 1. Rate limit por rota (`server/middleware/rateLimit.js`)

Middleware em memória com janela fixa, limite de entradas (`maxEntradas = 5000`) e identificação por `usuarioId` (quando autenticado) ou IP (`x-forwarded-for` / `req.ip`).

Cabeçalhos retornados:
- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`
- `Retry-After` (em respostas HTTP `429`)

| Rota | Padrão / min | Variável de ambiente |
|---|---|---|
| `POST /api/direcao/planejar` | 20 | `RATE_LIMIT_DIRECAO_MAX` |
| `POST /api/qualidade/auditar` | 30 | `RATE_LIMIT_QUALIDADE_MAX` |
| `POST /api/legendas` | 30 | `RATE_LIMIT_LEGENDAS_MAX` |
| `POST /api/agentes/plano` | 20 | `RATE_LIMIT_PLANOS_MAX` |
| `POST /api/render/jobs` | 15 | `RATE_LIMIT_RENDER_MAX` |
| `POST /api/render` | 10 | `RATE_LIMIT_RENDER_SYNC_MAX` |
| `POST /api/agentes/executar` | 10 | `RATE_LIMIT_AGENTES_MAX` |
| `POST /api/voz` | 20 | `RATE_LIMIT_VOZ_MAX` |
| `POST /api/sonic/gerar` | 20 | `RATE_LIMIT_SONIC_MAX` |

Janela global configurável via `RATE_LIMIT_WINDOW_MS` (padrão `60000`).

> **Nota de escala:** em produção com múltiplos workers/instâncias, o store em memória deve ser substituído por Redis/Upstash compartilhado.

## 2. Persistência de cotas (`server/quotaStore.js` + `supabase/schema.sql`)

- Tabela idempotente `public.uso_cotas_diarias` adicionada em `supabase/schema.sql`:
  - Chave primária composta: `(user_id, dia)`
  - RLS habilitado com leitura restrita ao próprio usuário (`auth.uid() = user_id`).
  - **Sem** policies de escrita para `anon`/`authenticated`; gravação exclusiva do backend via `service_role`.
- Função atômica `public.incrementar_cota_diaria(p_user_id, p_dia, p_usa_3d, p_duracao_segundos)` com `security definer`, `set search_path = public`, revogada de `public`, `anon` e `authenticated` e concedida apenas a `service_role`.
- Degradação segura: se o Supabase não estiver configurado ou ficar temporariamente indisponível, o `createQuotaStore` registra aviso sem vazar segredos e opera em `memoria_fallback`.

## 3. Novo endpoint autenticado

- `GET /api/cotas/me` (protegido por `exigirUsuario`): retorna exclusivamente a cota diária do usuário autenticado, limites ativos e origem (`supabase` ou `memoria_fallback`).

## 4. Validações adicionais em rotas POST utilitárias

- `POST /api/qualidade/auditar`: valida tipo de array e limita a `200` cenas por chamada (`HTTP 400` se excedido).
- `POST /api/legendas`: limita a `200` cenas por chamada (`HTTP 400` se excedido).

## 5. Ações externas pendentes para ativar em staging

Nenhuma alteração foi executada em produção ou serviços externos:
1. Aplicar manualmente `supabase/schema.sql` no ambiente de **staging** (SQL Editor) quando autorizado.
2. Configurar variáveis `RATE_LIMIT_*` (se desejar sobrescrever os padrões) no ambiente de staging.
3. Validar `GET /api/cotas/me` e `POST /api/render/jobs` contra o Supabase real de staging.
