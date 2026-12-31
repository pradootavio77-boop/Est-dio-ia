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
- `☑` Avatar — consistência dos personagens (`ativo_hibrido`).
- `☑` Mundo — cenários e ambientes (`ativo_hibrido`).
- `☑` Vision — identidade visual, iluminação, enquadramento e prompts (`ativo_hibrido`).
- `☑` Voice — preparação de trechos TTS e estimativa de duração (`ativo_local`).
- `◐` Sonic — música e efeitos sonoros (`parcial_planejamento`: sugere trilha e cues de SFX, mas **não** sintetiza música externa ainda).
- `☑` Motion — animações, ações e movimentos de câmera (`ativo_local`).
- `☑` Editor — montagem, timeline e consolidação (`ativo_local`).
- `☑` Legenda — SRT/VTT sincronizado e checagem de acessibilidade CPS (`ativo_local`).
- `☑` Guardião — auditoria estrutural, erros, avisos e nota (`ativo_local`).
- `☑` Agentes executam tarefas reais, trocam resultados estruturados, Atlas seleciona apenas os necessários, ondas independentes rodam em paralelo (`Promise.allSettled`).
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
- `☑` Fila assíncrona de renderização com progresso real, timeout, métricas e limite de fila (`render-service.js`, `/api/render/jobs`, `/api/render/jobs/:id`, `/api/render/metricas`).
- `☑` Retenção separada para áudios temporários (`.mp3`, 2h) e vídeos finais (`.mp4`, 7 dias) em `server.js`.
- `☑` Biblioteca local (`videoStorage.js`/IndexedDB) lista, abre, baixa, renomeia e exclui vídeos finais.
- `◐` Persistência de vídeos após reinício do servidor — tabela `videos_finais` criada no SQL e documentação do bucket `videos-finais` pronta; upload automático para Supabase Storage/volume persistente ainda não ligado no backend.
- `☐` Testar renderização MP4 ponta a ponta, arquivos grandes e vídeos longos no ambiente publicado.

## 9. Escala e experiência ilimitada
- `☑` Métricas reais de tempo, RAM (`rssMb`/`heapUsedMb`), uptime e fila expostas (`GET /api/render/metricas` e `render_jobs.metricas`).
- `☐` Teste de carga multiusuário e validação da meta de 50 vídeos curtos/dia (requer servidor publicado com recursos adequados).

## 10. Testes e lançamento
- `☑` Build do frontend (`npm run build`) executado sem erros (`1.50s`).
- `☑` Sintaxe de todos os arquivos JS de backend verificada (`node --check`).
- `☑` Backend inicia e endpoints principais respondem em teste local HTTP (`/api/status`, `/api/agentes`, `/api/agentes/plano`, `/api/legendas`, `/api/render/metricas`, `/api/ia/provedores`, bloqueio sem auth em `/api/agentes/executar` e `/api/render/jobs`).
- `☑` Testes unitários do registro dos 12 agentes, legendas SRT/VTT/CPS, orquestrador local, retry em IA simulada, bloqueio por orçamento (`maxChamadasIA`) e contrato do Ollama.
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

## 13. Auditoria local de continuidade (2026-12-27)
Snapshot do estado encontrado antes das implementações da seção 14.
- `☑` Repositório público clonado; branch local de auditoria criada em `0248543` (head da PR #4). `main` permanece separado; nenhuma PR foi integrada nem alterada remotamente.
- `☑` `node --check` passou em `server.js`, `render-service.js`, `agents/orchestrator.js`, `agents/registry.js` e `server/aiProviders.js`.
- `☑` `npm run build` foi executado na etapa seguinte; a seção 14 registra o resultado atual.
- `◐` A tabela `render_jobs` recebe atualizações via service role, mas a fila, as opções dos trabalhos e o executor estão em memória. Não há restauração/reagendamento ao iniciar; persistir metadados sozinho não torna a fila durável.
- `◐` `/videos` é servido com `express.static(OUTPUT_DIR)` sem verificação de sessão por arquivo. `REQUIRE_AUTH_MEDIA` protege endpoints de geração, mas não restringe leitura dos arquivos estáticos; URLs de mídia não devem ser tratadas como privadas.
- `◐` `videos_finais` armazena metadados, mas o caminho de render atual grava em `OUTPUT_DIR` e não envia MP4 ao Storage nem registra item de biblioteca. A retenção local pode apagar vídeos depois de sete dias.
- `☐` Executar SQL no Supabase de produção, integrar o bucket privado, validar autenticação de mídia, recuperação de jobs, render MP4 real, provedores com credenciais, carga e dispositivos publicados — não feito nesta auditoria local.

## 14. Continuação: segurança, fila e armazenamento (2026-12-27)
- `◐` **Segurança:** removido o `express.static(OUTPUT_DIR)`. As rotas de mídia validam o Bearer token com Supabase e filtram os registros pelo `user_id`. O proxy privado valida o `storage_path` salvo contra usuário/job/UUID antes de chamar Storage com a chave exclusiva do servidor. `/videos/:arquivo` também exige autenticação e propriedade de job concluído; áudio temporário exige dono em memória. IndexedDB filtra e valida operações pelo `userId`.
- `◐` **Fila persistente:** payload, tentativas e leases são persistidos em `render_jobs`. O RPC `claim_render_job` atualiza condicionalmente um único job disponível/expirado; no restart, jobs `em_fila` e `renderizando` são reconstruídos e todos passam novamente pelo claim. Render possui até três tentativas com backoff exponencial; timeout não repete, porque o renderer não confirma cancelamento da operação original.
- `◐` **Biblioteca:** o MP4 é enviado em stream ao bucket privado `videos-finais`. Cada claim/finalização usa objeto imutável exclusivo, evitando que um worker antigo sobrescreva o upload do novo; o RPC `complete_render_job` grava metadados e conclui o job na mesma transação. As rotas autenticadas listam, abrem e baixam itens remotos; IndexedDB local permanece disponível.
- `◐` O SQL de bucket privado, RLS e RPCs está preparado em `supabase/schema.sql`; não foi aplicado em produção.
- `☑` `npm run build` passou; permanece aviso de chunks maiores que 500 kB.
- `☑` Testes Node com Supabase/Storage simulados: 15 passaram, incluindo autenticação, isolamento, Range, claim recusado, token de fencing por claim, recuperação de backlog acima do limite normal, recuperação sem sobrescrita, backoff, upload/finalização, perda de lease, limpeza de token/lease em job terminal e biblioteca local.
- `☑` Schema e RPCs testados em PGlite local efêmero: instalação do schema (com `CREATE EXTENSION pgcrypto` omitido porque PGlite não fornece essa extensão), claim concorrente, reclaim de lease expirado, rollback da transação de finalização, conclusão e validação de caminho passaram.
- `☑` `node --check` e `git diff --check` passaram. Uma instalação limpa de npm e build em diretório temporário passaram com `--legacy-peer-deps`.
- `◐` Não executado Docker de verdade (CLI indisponível), `npx remotion browser ensure`, render MP4 com Chromium/FFmpeg, upload em Storage real nem reinício contra Supabase real. Nenhum SQL foi executado em produção.
- `☑` Alterações locais na branch `audit-pr4`; sem push, merge ou exclusão de branch.

## 15. Segunda revisão técnica (2026-12-27)
- `☑` Corrigido risco de colisão entre workers: caminho aleatório por finalização, persistido no registro, deixa uploads de workers antigos isolados.
- `☑` Claim gera token de fencing novo por job, inclusive após reinício com o mesmo nome de worker; atualizações e conclusão exigem o token atual.
- `☑` Corrigida reconciliação após resposta ambígua: só confirma sucesso quando job e registro da biblioteca apontam para o mesmo objeto.
- `☑` Fortalecida transação SQL: comparação de worker trata `NULL` corretamente e falha com exceção/rollback se a atualização do job não afetar exatamente uma linha.
- `☑` Restauração não para no limite de novos enqueues: todos os jobs já aceitos pelo banco são reconstruídos mesmo que o backlog exceda o limite local.
- `☑` Proxy aceita somente objeto com caminho `UUID-do-usuário/job-ID/UUID-v4.mp4`, mantém autenticação/ownership, propaga Range e não revela URL assinada/pública.
- `☐` Permanecem pendentes integração real no Supabase, validação de RLS/Storage no ambiente autorizado, Docker image build e teste de render real.

## 16. Verificação de envio e plano de staging (2026-12-27)
- `☑` `502e6ce420d3dfa6078e4c859a92b15e400e1c1d` existe como objeto commit, é HEAD de `audit-pr4`, passa `git show --check` e tem como pai o commit remoto `0248543db45afbee6732ecba3329bbf52cd8780a` da branch da PR #4.
- `☑` A branch local estava limpa antes desta atualização. O remoto não tem `refs/heads/audit-pr4`.
- `◐` `git push -u origin audit-pr4` foi tentado sem force; falhou antes de enviar por falta de credenciais (`could not read Username for 'https://github.com'`). Nenhuma referência remota foi criada ou alterada. `gh`, helper Git e token de ambiente não estão disponíveis nesta sessão.
- `☑` Roteiro de staging, variáveis e verificações de upload/download/autenticação/retomada descritos em [`VALIDACAO_SUPABASE_STORAGE.md`](VALIDACAO_SUPABASE_STORAGE.md).
- `☑` Não houve SQL, gravação, alteração de configuração nem outra mutação em Supabase; não houve contratação, merge ou exclusão de branch.
- `☐` Próxima ação para enviar: autenticar GitHub neste ambiente com o credential helper ou uma chave SSH autorizada; depois fazer push normal de `audit-pr4`. Não enviar token/chave pelo chat.

## 17. Pré-execução Supabase de produção (2026-12-27)
- `☑` Branch confirmada: `audit-pr4`, alinhada a `origin/audit-pr4`, sem alterações de código pendentes antes desta atualização.
- `☑` Projeto confirmado no dashboard por vínculo ao repositório: `gerador de video` / `pradootavio77-boop/Est-dio-ia`; status mostrado pelo painel: `Healthy`.
- `☑` URL do projeto foi conferida no painel e não foi gravada em arquivo nem exposta em log do projeto.
- `◐` O projeto está no Free Plan e o painel informa que backups do projeto não estão incluídos; a área de Backups mostra `No backups`.
- `☐` Backup lógico externo verificável ainda não existe. O usuário foi orientado a criá-lo com a conexão segura do botão `Connect`, sem enviar senha ou arquivo pelo chat.
- `☐` `supabase/schema.sql` não foi executado. Não houve alteração de tabelas, funções, RLS, Storage ou dados.
- `☐` Testes reais de backend, fila, upload, biblioteca e recuperação continuam pendentes até existir backup externo e acesso operacional seguro ao banco.

## 18. Execução e verificação do schema no Supabase (2026-12-27)
- `☑` Backup lógico externo foi criado e validado pelo usuário antes da execução: `estudio-ia-before-schema.dump`, 354 KB, leitura do catálogo confirmada com `pg_restore --list`.
- `☑` O projeto correto foi confirmado no painel (`gerador de video`, vinculado a `pradootavio77-boop/Est-dio-ia`, status `Healthy`). Nenhuma credencial foi copiada para o repositório ou para o chat.
- `☑` `supabase/schema.sql` foi executado uma vez no SQL Editor do projeto de produção autorizado. Resultado exibido pelo painel: `Success. No rows returned`.
- `☑` A consulta inicial acidental contendo texto de shell falhou antes de qualquer alteração; ela foi descartada e não produziu mutação. O schema correto foi executado em uma aba nova, sem repetir a aplicação.
- `☑` Verificação somente leitura confirmou os seis objetos de tabela (`personagens`, `projetos`, `ai_connections`, `agent_runs`, `render_jobs`, `videos_finais`), RLS habilitado nas seis tabelas, as 12 políticas esperadas e o bucket privado `videos-finais`.
- `☑` Verificação somente leitura confirmou as assinaturas `claim_render_job(text,text,integer)` e `complete_render_job(text,text,uuid,text,text,bigint,numeric,integer,jsonb)`, ambas `security_definer=true`, executáveis por `service_role` e não executáveis por `authenticated`.
- `☑` O falso negativo observado em uma consulta auxiliar veio da expressão de diagnóstico usada (não da ausência das funções); a consulta posterior por `pg_proc` e privilégios confirmou as funções e permissões corretas. Uma consulta auxiliar com `oid` não qualificado também falhou sem alterar dados.
- `◐` A conexão SQL/Storage do projeto foi validada pelo painel, mas não há endpoint de backend publicado nem variáveis secretas disponíveis nesta sessão para exercitar o servidor real sem expor credenciais.
- `◐` Persistem pendentes o smoke test operacional com usuário autenticado, upload/download de um MP4 real, recuperação da fila após reinício e listagem remota da biblioteca. Não foram inseridos dados de teste nem arquivos em produção.

## 19. Auditoria local dos 12 agentes (2026-12-28)
- `☑` O pipeline local foi executado com roteiro de teste, sem provedor externo, e concluiu os 12 agentes em 12 etapas: Atlas, Script, Cinema, Avatar, Mundo, Vision, Voice, Sonic, Motion, Editor, Legenda e Guardião.
- `☑` Corrigido o descarte dos timers de timeout do orquestrador em `agents/orchestrator.js`; uma execução concluída não mantém o processo Node aguardando até o timeout configurado.
- `☑` Adicionado `tests/agents-orchestrator.test.js`, cobrindo execução local dos 12 agentes, saída do Sonic, montagem pronta para render e encerramento rápido do processo.
- `☑` `npm test` passou com 16 testes; `npm run build`, `node --check` dos módulos de backend/agentes e `git diff --check` também passaram.
- `◐` Sonic continua limitado ao planejamento de trilha/cues SFX; síntese ou mixagem de arquivos de áudio ainda requer uma decisão de arquitetura e um motor local/externo autorizado.
