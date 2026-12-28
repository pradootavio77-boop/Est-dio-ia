# Auditoria de integração real — 2026-12-28 (somente leitura)

Escopo desta etapa: identificar o estado real dos serviços publicados e separar o que pode ser testado com segurança do que exige autorização expressa. Nenhum SQL foi executado, nenhum push/merge/deploy foi feito, nenhum dado de produção foi criado ou alterado e nenhuma credencial foi copiada para o repositório, para este documento ou para o chat.

Conclusão principal: **a integração real ainda não pode ser declarada aprovada**. Os serviços publicados hoje executam o código antigo da `main` (versão 2.0.0), não a branch `integracao/estudio-ia` (versão 2.1.0). Tudo o que foi comprovado abaixo é leitura pública e anônima; login, RLS autenticada, escrita, fila, render e biblioteca da branch continuam pendentes.

## 1. Serviços localizados

| Serviço | URL/identificação | Estado observado |
|---|---|---|
| Backend Render | `https://opradodigital.onrender.com` | Ativo; `/api/status` responde `versao: "2.0.0"` (a branch local está em `2.1.0`). |
| Frontend Vercel (principal) | `https://est-dio-ia-green.vercel.app` | Ativo; serve `index-EOYy7aOn.js` (1.494.387 bytes), último `last-modified` em 2026-12-28 04:08 UTC. |
| Frontend Vercel alternativo | `https://est-dio-ia.vercel.app` | Ativo, porém com bundle ainda mais antigo (`index-63OgcZeK.js`, 498.963 bytes), sem Supabase/backend embutidos. Não é o candidato principal. |
| Cloudflare Worker | não localizado | Não há `wrangler.toml`, código de Worker nem URL `*.workers.dev` no repositório ou no bundle publicado. O bundle chama o Render diretamente. |

Observação: as respostas do Render trazem `server: cloudflare` / `x-render-origin-server: Render` (proxy de borda da própria Render), o que não é um Cloudflare Worker do projeto.

## 2. Divergência entre a branch e o que está publicado

O bundle publicado `est-dio-ia-green.vercel.app/assets/index-EOYy7aOn.js` contém apenas rotas antigas: `/api/organizar-roteiro`, `/api/voz`, `/api/render`, `/api/personagens/gerar-imagem` e `/api/ia/*`. Ele aponta para `https://opradodigital.onrender.com` e usa um projeto Supabase público (`auth/v1` e chave publicável embutida).

Já o backend publicado (`/api/status` resposta real):

```json
{"sucesso":true,"mensagem":"Servidor do Estúdio IA funcionando!","versao":"2.0.0","supabaseConfigurado":true,"cofreConfigurado":true,"corsRestrito":false,"authVozRenderAtiva":true}
```

Rotas da branch testadas no backend publicado, sem token:

| Rota testada | Resultado real | Interpretação |
|---|---|---|
| `GET /api/status` | 200 JSON, `versao: 2.0.0` | Backend antigo; faltam `totalAgentes`, `ollamaConfigurado`, `filaRender`. |
| `GET /api/agentes` | 200 com HTML do SPA | Rota não existe no deploy antigo (cai no fallback do frontend). |
| `GET /api/render/metricas` | 200 com HTML do SPA | Rota não existe no deploy antigo. |
| `GET /api/render/jobs` e `/api/render/jobs/:id` | 200 com HTML do SPA | Fila assíncrona não existe no deploy antigo. |
| `GET /api/videos` | 200 com HTML do SPA | Biblioteca remota não existe no deploy antigo. |
| `POST /api/render/jobs` | 404 HTML | Fila assíncrona não existe no deploy antigo. |
| `POST /api/agentes/executar` e `/api/agentes/plano` | 404 HTML | Orquestrador de 12 agentes não existe no deploy antigo. |
| `GET /api/testar-voz` sem token | 401 JSON | Proteção de autenticação ativa no deploy antigo. |
| `POST /api/voz` sem token | 401 JSON | Proteção de autenticação ativa no deploy antigo. |
| `POST /api/render` sem token | 401 JSON | Proteção de autenticação ativa no deploy antigo. |
| `GET /api/ia/conexoes` sem token | 401 JSON | Proteção de autenticação ativa no deploy antigo. |
| `OPTIONS /api/render/jobs` com `Origin: https://est-dio-ia-green.vercel.app` | 204, `access-control-allow-origin: *` | CORS aberto; `/api/status` informa `corsRestrito: false` (provavelmente `ALLOWED_ORIGINS` não configurada no Render). |

Consequência: testar login/upload/render contra o backend publicado hoje validaria o código antigo da `main`, não a branch `integracao/estudio-ia`. Para auditar a integração real das entregas desta branch é necessário, antes, **autorização para publicar a branch** (ou um ambiente de staging equivalente).

## 3. Supabase — o que foi verificado sem autenticação

Fonte: URL e chave publicável lidas do bundle público do frontend. A chave não foi impressa nem gravada; a URL do projeto também não é repetida aqui.

| Verificação (somente leitura, sem login) | Resultado real |
|---|---|
| `GET /auth/v1/settings` | 200; provedor `email` habilitado; `disable_signup: false`; `mailer_autoconfirm: false`. |
| `GET /auth/v1/health` | 200; GoTrue `v2.200.0` operacional. |
| Preflight CORS de `/auth/v1/token` a partir da origem Vercel | 200; `access-control-allow-origin: *`. |
| `SELECT` anônimo em `personagens`, `projetos`, `agent_runs`, `render_jobs`, `videos_finais` | 200 com `[]` (sem linhas): as tabelas existem e o RLS/anon não entrega registros. |
| `SELECT` anônimo em `ai_connections` | 401 `permission denied for table ai_connections`. |
| RPC `claim_render_job` como anon | 404 `PGRST202`: não exposta ao anon (consistente com grant apenas para `service_role`; não prova presença/ausência da função sem service role). |
| Storage: `GET /storage/v1/bucket/videos-finais` como anon | 400 `Bucket not found`. |
| Storage: `GET /storage/v1/object/videos-finais/inexistente.mp4` como anon | 400 `not_found`. |
| Storage: `GET /storage/v1/object/public/videos-finais/inexistente.mp4` como anon | 400 `Bucket not found`. |
| Storage: `POST /storage/v1/object/list/videos-finais` como anon | 200 com `[]`. |

Limites: sem login não é possível confirmar que o RLS filtra corretamente por `auth.uid()` com dados reais, que as RPCs estão presentes e funcionam, nem que o bucket privado existe/está configurado como esperado — os resultados anônimos são compatíveis tanto com RLS restritivo quanto com bucket invisível para anon. O `GET /api/status` do backend publicado informa `supabaseConfigurado: true`, mas isso só confirma presença de variáveis no servidor.

## 4. O que pode ser testado com segurança (sem autorização especial)

Já executado nesta auditoria, sem efeitos colaterais:

- `GET` em páginas públicas e assets do frontend Vercel (green e alternativo).
- `GET` em endpoints públicos do Render (`/api/status`, `/api/ia/provedores`).
- `GET`/`POST` em rotas protegidas **sem token**, apenas para confirmar 401/404 (nenhuma gravação ocorre quando a autenticação falha antes do handler).
- `OPTIONS` de CORS.
- `GET` públicos do Supabase Auth (settings/health) e `SELECT`/listagens anônimas que o RLS bloqueia.
- Análise estática dos bundles públicos.

Também é seguro, quando houver autorização para publicar a branch: repetir as sondagens públicas acima no novo deploy e conferir que `/api/status` passa a `2.1.0` e que as rotas novas respondem 401 (e não HTML/404).

## 5. O que exige autorização expressa

| Ação | Por que exige autorização | Observações |
|---|---|---|
| `git push` da branch e abertura/atualização de PR | Ação externa no GitHub | Necessário para qualquer deploy automático da Vercel/Render pela branch. |
| Deploy da branch na Vercel (preview ou produção) | Publicação externa e mudança do que os usuários veem; consome build | `vite.config.js` exige `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLIC` e `VITE_VOICE_API_URL` no build. |
| Deploy/redeploy da branch no Render | Publicação externa; consome build/CPU; possível indisponibilidade | Hoje o Render está em `2.0.0`; o Docker atual exige `VITE_*` como build args/ambiente (o `render.yaml` não declara `buildArgs`) e `REMOTION_BROWSER_EXECUTABLE=/usr/bin/chromium`. Sem `VITE_*` o build falha de propósito. |
| Alterar variáveis no Render (`ALLOWED_ORIGINS`, `VITE_*` etc.) | Muda configuração de produção | Hoje `corsRestrito: false` (`Access-Control-Allow-Origin: *`). |
| Login com conta real e uso de sessão/token | Acesso a conta de usuário e dados pessoais | A senha/código devem ser digitados pelo próprio usuário; não pedir credenciais no chat. Pode ser feito pelo usuário no celular/navegador. |
| Testes autenticados de RLS/isolamento A x B | Exigem duas sessões reais | Preferível em projeto Supabase de staging descartável; em produção exige autorização específica. |
| Criar personagens/projetos, executar agentes, enfileirar render e enviar MP4 ao Storage em produção | Escrita real em `personagens`/`projetos`, `agent_runs`, `render_jobs`, `videos_finais` e bucket, além de consumo de CPU/RAM no Render | O teste deixa registros/objetos residuais; não há SQL nem rota de exclusão remota para limpar tudo. Melhor em staging ou com conta descartável e ciência de que os dados de teste permanecem. |
| Gerar voz real via EdgeTTS no servidor publicado | Consome recurso externo e cria arquivo temporário | Só faz sentido depois do deploy da branch; sem custo direto conhecido, mas requer token de usuário. |
| Testar IA com chave real (Gemini/OpenRouter/etc.) | Pode consumir cota gratuita ou gerar cobrança na conta do usuário | Exige o usuário conectar a própria chave; não usar sem autorização explícita. O modo local dos agentes não precisa de IA paga. |
| Executar SQL ou apagar dados/objetos de produção | Expressamente proibido nesta missão | Não será feito. |
| Acessar Cloudflare Worker | Serviço não identificado no repositório | Necessário o usuário informar URL/repositório e autorizar o teste. |

## 6. O que ainda não foi comprovado

- Nenhum login real, nenhuma leitura autenticada e nenhuma escrita em Supabase/Storage de produção.
- Nenhum render MP4, fila, upload, biblioteca ou download no backend publicado (que ainda roda o código antigo).
- Nenhuma validação de RLS com dois usuários reais nem das RPCs `claim_render_job`/`complete_render_job` no projeto real.
- Nenhuma verificação do frontend publicado da branch (seletor de estilo visual, editor corrigido, biblioteca sem duplicatas, estado “Abrindo...”, downloads saneados e agentes).
- Nenhuma verificação de `docker build`, Chromium no container do Render, `ALLOWED_ORIGINS` ou variáveis `VITE_*` em produção.
- Cloudflare Worker inexistente/localizado até o momento.

## 7. Próximo passo recomendado

Para transformar a auditoria em integração real comprovada, nesta ordem:

1. O usuário autorizar push da branch e deploy controlado (preview na Vercel e/ou staging no Render) — ou informar URLs de staging já existentes.
2. Confirmar que o deploy da branch passa `/api/status` para `2.1.0` e expõe as rotas novas com 401 sem token.
3. Para testes autenticados, o usuário indicar o ambiente (staging preferencial ou produção com ciência de dados residuais), fornecer o teste via login manual no navegador do celular (sem compartilhar senha no chat) e autorizar os testes de escrita/render.
4. Informar o Cloudflare Worker (URL/repositório) se ele fizer parte da arquitetura.

Até essa autorização, o estado real é: **código local validado (36 testes + E2E real local com Supabase simulado); publicação atual limitada à `main` v2.0.0; auditoria real dos serviços publicados apenas em modo leitura pública/anônima; integração real da branch não aprovada.**
