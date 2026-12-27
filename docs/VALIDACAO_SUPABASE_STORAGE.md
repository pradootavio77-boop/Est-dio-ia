# Roteiro de validação real: Supabase, Storage e fila

Este roteiro é para um projeto Supabase de desenvolvimento/staging isolado. Ele não autoriza aplicar SQL, criar ou excluir dados, alterar configurações de produção, contratar plano ou habilitar recursos pagos. O schema já foi aplicado e verificado no projeto de produção autorizado; estes testes operacionais continuam deliberadamente restritos a staging.

## Configuração necessária

### Backend (Render/Docker)

Obrigatórias para autenticação de mídia, consulta ao banco e Storage:

- `SUPABASE_URL`: URL do projeto de staging, por exemplo `https://<project-ref>.supabase.co`.
- `SUPABASE_SERVICE_ROLE_KEY`: chave de service role do mesmo projeto, somente no ambiente do servidor. Não colocar em Vite, navegador, issue, log ou chat.
- `SUPABASE_VIDEO_BUCKET=videos-finais`: nome do bucket usado pelo backend.

Para validar o restante do backend e dos recursos de IA:

- `AI_ENCRYPTION`: 64 caracteres hexadecimais (32 bytes). Não é usada para autenticar vídeos, mas o status do servidor mostra o cofre como configurado somente com esse valor válido.
- `PORT=3000` (o servidor também usa 3000 como padrão).
- `ALLOWED_ORIGINS`: origem exata do frontend de staging, sem curinga, quando os testes forem feitos pelo navegador.
- `OUTPUT_DIR=./out` (padrão), `RENDER_CONCURRENCY=1`, `RENDER_MAX_QUEUE=10` e `MAX_RENDER_TIMEOUT_MS=600000` para o teste curto de render.
- `RENDER_WORKER_ID`: opcional; usar nome distinto por instância de staging. Cada claim ainda recebe token único.

`TEMP_MAX_AGE_MS` e `VIDEO_MAX_AGE_MS` são opcionais para esta validação. Não é necessário configurar provedor de IA nem Ollama.

### Frontend (Vercel/local)

- `VITE_SUPABASE_URL`: a mesma URL de staging usada pelo backend.
- `VITE_SUPABASE_PUBLIC`: chave pública `anon`/publishable do mesmo projeto; nunca usar a service role no frontend.
- `VITE_VOICE_API_URL`: URL base do backend de staging, sem `/api` no final.

### Projeto Supabase de staging

- Criar/usar duas contas de teste distintas em Auth, chamadas aqui de usuário A e usuário B.
- Antes da validação, o responsável pelo projeto deve aplicar `supabase/schema.sql` **somente nesse projeto de staging**. Não executar no projeto de produção como parte deste roteiro.
- Confirmar que `videos-finais` aparece como privado (`public=false`), limite de arquivo de 2 GiB e MIME permitido `video/mp4`.
- Confirmar RLS em `render_jobs` e `videos_finais`, leitura por `auth.uid() = user_id`, ausência de escrita cliente nos metadados e execução de `claim_render_job`/`complete_render_job` somente por `service_role`.
- O cliente usa o proxy autenticado do backend. Não criar URL pública nem entregar service role ao navegador.

## Sequência de testes

1. **Configuração sem revelar segredos:** iniciar o backend contra staging e consultar `GET /api/status`. Esperado: `supabaseConfigurado: true`, `authVozRenderAtiva: true`; se `AI_ENCRYPTION` estiver corretamente configurada, `cofreConfigurado: true`. Não registrar o corpo de variáveis nem cabeçalhos de autenticação.

2. **Autenticação e isolamento:** com nenhum token, chamar `GET /api/videos` e `GET /api/videos/by-job/job-inexistente/content`; esperado `401`. Com token de usuário A, listar apenas itens de A. Com token de B, tentar ler o `jobId` de A; esperado `404`, sem bytes de mídia.

3. **Upload real em staging:** com token de A, enviar um job curto de 2 segundos a `POST /api/render/jobs`, com `title`, `durationInSeconds: 2`, `scenes` (uma cena simples), `sceneDurations: [2]`, `characters: []` e `audioClips: []`. Guardar o `job.id` retornado. Consultar `GET /api/render/jobs/:id` a cada 5–10 segundos até `concluido` ou `erro`, respeitando `MAX_RENDER_TIMEOUT_MS`.

4. **Registro e listagem:** depois de `concluido`, consultar `GET /api/videos` com o mesmo token. Deve aparecer um registro com `render_job_id` igual ao job, título, tamanho e formato MP4. No painel do projeto de staging, verificar que existe um objeto privado no bucket `videos-finais`, sob pasta do UUID de A e caminho do job. Não editar nem apagar o registro.

5. **Download/proxy e Range:** solicitar `GET /api/videos/by-job/:jobId/content` com token de A; esperado `200`, `Content-Type: video/mp4` e bytes não vazios. Fazer uma segunda solicitação com `Range: bytes=0-3`; esperado `206` e `Content-Range` coerente. Confirmar que `/api/videos` não entrega `storage_path`, URL pública ou URL assinada.

6. **Acesso direto ao Storage:** no navegador sem token, tentar o endpoint privado `/storage/v1/object/videos-finais/<caminho>` e a forma `/storage/v1/object/public/...`. Nenhum deles deve entregar o MP4. Confirmar visualmente no dashboard que o bucket continua privado; não gerar URL assinada para contornar o proxy.

7. **Recuperação de fila:** em staging, enfileirar dois jobs curtos com `RENDER_CONCURRENCY=1`. Aguardar o primeiro ficar `renderizando` e o segundo permanecer `em_fila`; encerrar abruptamente somente o processo de staging e reiniciá-lo. O job em fila deve ser retomado; o job com lease ainda válida não pode ser reivindicado por outro worker. Após expirar `lease_until` (mínimo de 30 minutos na configuração atual), o segundo processo deve obter claim com novo token e continuar, preservando o contador de tentativas. Acompanhar ambos com `GET /api/render/jobs/:id` e verificar um único item final por job.

8. **Limites da validação de falha:** falhas de upload/RPC e corrida entre workers já têm cobertura por mocks locais e PGlite. Não provocar falha, alterar políticas ou apagar objetos no projeto real como parte deste roteiro. Qualquer teste destrutivo ou limpeza de dados precisa de autorização explícita e ambiente descartável.

## Estado e limites

Os testes HTTP locais usam Supabase/Storage simulados; os RPCs e o schema foram exercitados localmente em PGlite. Ainda não houve autenticação com contas reais, upload/download em Supabase, reinício de worker publicado, execução de Chromium/FFmpeg real nem build Docker. A validação real permanece pendente até haver configuração de staging autorizada e ambiente com credenciais válidas.
