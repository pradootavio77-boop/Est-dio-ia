-- Estúdio IA — Schema SQL completo para Supabase (PostgreSQL)
-- Execute este arquivo no SQL Editor do seu projeto Supabase.
-- Ele é idempotente (pode ser reexecutado com segurança).

-- Extensão para geração de UUID
create extension if not exists pgcrypto;

-- Função utilitária para manter colunas de atualização em sincronia
create or replace function public.estudio_definir_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  if to_jsonb(new) ? 'atualizado_em' then
    new.atualizado_em = now();
  end if;
  if to_jsonb(new) ? 'updated_at' then
    new.updated_at = now();
  end if;
  return new;
end;
$$;

-- ============================================================================
-- 1. PERSONAGENS (usado por src/CloudApp.jsx e src/cloudStorage.js)
-- ============================================================================
create table if not exists public.personagens (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  dados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_personagens_user_id
  on public.personagens (user_id);

drop trigger if exists trg_personagens_atualizado_em on public.personagens;
create trigger trg_personagens_atualizado_em
before update on public.personagens
for each row execute function public.estudio_definir_atualizado_em();

alter table public.personagens enable row level security;

drop policy if exists "personagens_select_own" on public.personagens;
create policy "personagens_select_own"
  on public.personagens for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "personagens_insert_own" on public.personagens;
create policy "personagens_insert_own"
  on public.personagens for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "personagens_update_own" on public.personagens;
create policy "personagens_update_own"
  on public.personagens for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "personagens_delete_own" on public.personagens;
create policy "personagens_delete_own"
  on public.personagens for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 2. PROJETOS (usado por src/cloudStorage.js)
-- ============================================================================
create table if not exists public.projetos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null default 'Sem título',
  dados jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists idx_projetos_user_atualizado
  on public.projetos (user_id, atualizado_em desc);

drop trigger if exists trg_projetos_atualizado_em on public.projetos;
create trigger trg_projetos_atualizado_em
before update on public.projetos
for each row execute function public.estudio_definir_atualizado_em();

alter table public.projetos enable row level security;

drop policy if exists "projetos_select_own" on public.projetos;
create policy "projetos_select_own"
  on public.projetos for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "projetos_insert_own" on public.projetos;
create policy "projetos_insert_own"
  on public.projetos for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "projetos_update_own" on public.projetos;
create policy "projetos_update_own"
  on public.projetos for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "projetos_delete_own" on public.projetos;
create policy "projetos_delete_own"
  on public.projetos for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 3. CONEXÕES DE IA CRIPTOGRAFADAS (EXCLUSIVO DO SERVIDOR VIA SERVICE ROLE)
-- Nenhuma policy é criada para anon/authenticated: o frontend NUNCA acessa
-- encrypted_key, encryption_iv ou encryption_tag diretamente.
-- ============================================================================
create table if not exists public.ai_connections (
  user_id uuid not null references auth.users (id) on delete cascade,
  provider text not null,
  encrypted_key text not null,
  encryption_iv text not null,
  encryption_tag text not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

drop trigger if exists trg_ai_connections_updated_at on public.ai_connections;
create trigger trg_ai_connections_updated_at
before update on public.ai_connections
for each row execute function public.estudio_definir_atualizado_em();

alter table public.ai_connections enable row level security;
-- Sem policies públicas intencionalmente: somente SUPABASE_SERVICE_ROLE_KEY lê/grava.

-- ============================================================================
-- 4. HISTÓRICO DE EXECUÇÕES DOS 12 AGENTES (agents/orchestrator.js)
-- ============================================================================
create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null default 'Execução sem título',
  status text not null check (status in ('planejado', 'executando', 'concluido', 'parcial', 'erro')),
  modo text not null default 'hibrido',
  provedor text,
  modelo text,
  plano jsonb not null default '{}'::jsonb,
  etapas jsonb not null default '[]'::jsonb,
  erros jsonb not null default '[]'::jsonb,
  metricas jsonb not null default '{}'::jsonb,
  criado_em timestamptz not null default now(),
  concluido_em timestamptz
);

create index if not exists idx_agent_runs_user_criado
  on public.agent_runs (user_id, criado_em desc);

alter table public.agent_runs enable row level security;

drop policy if exists "agent_runs_select_own" on public.agent_runs;
create policy "agent_runs_select_own"
  on public.agent_runs for select
  to authenticated
  using (auth.uid() = user_id);

-- Insert/Update/Delete feitos exclusivamente pelo backend com service_role.

-- ============================================================================
-- 5. FILA DE RENDERIZAÇÃO MP4 (render-service.js)
-- ============================================================================
create table if not exists public.render_jobs (
  id text primary key,
  user_id uuid references auth.users (id) on delete cascade,
  titulo text not null default 'Meu vídeo',
  status text not null check (status in ('em_fila', 'renderizando', 'concluido', 'erro')),
  progresso integer not null default 0 check (progresso between 0 and 100),
  video_url text,
  arquivo_nome text,
  tamanho_bytes bigint,
  duracao_segundos numeric,
  tempo_render_ms integer,
  erro text,
  metricas jsonb not null default '{}'::jsonb,
  render_data jsonb not null default '{}'::jsonb,
  tentativas integer not null default 0 check (tentativas >= 0),
  max_tentativas integer not null default 3 check (max_tentativas between 1 and 5),
  proxima_tentativa_em timestamptz,
  worker_id text,
  lease_until timestamptz,
  criado_em timestamptz not null default now(),
  iniciado_em timestamptz,
  concluido_em timestamptz
);

create index if not exists idx_render_jobs_user_criado
  on public.render_jobs (user_id, criado_em desc);

create index if not exists idx_render_jobs_status
  on public.render_jobs (status);

alter table public.render_jobs enable row level security;

drop policy if exists "render_jobs_select_own" on public.render_jobs;
create policy "render_jobs_select_own"
  on public.render_jobs for select
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- 6. BIBLIOTECA PERSISTENTE DE VÍDEOS FINAIS (metadados)
-- Regra do projeto: salvar apenas vídeos finais aprovados/exportados.
-- Os arquivos binários podem ser armazenados no bucket privado 'videos-finais'
-- do Supabase Storage ou em volume persistente no servidor.
-- ============================================================================
create table if not exists public.videos_finais (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  titulo text not null,
  storage_path text,
  render_job_id text unique references public.render_jobs (id) on delete set null,
  tamanho_bytes bigint,
  duracao_segundos numeric,
  formato text not null default 'mp4',
  origem text not null default 'servidor',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Atualizações compatíveis para projetos que já executaram a versão anterior.
alter table public.render_jobs
  add column if not exists render_data jsonb not null default '{}'::jsonb,
  add column if not exists tentativas integer not null default 0,
  add column if not exists max_tentativas integer not null default 3,
  add column if not exists proxima_tentativa_em timestamptz,
  add column if not exists worker_id text,
  add column if not exists lease_until timestamptz;
alter table public.videos_finais
  add column if not exists render_job_id text references public.render_jobs (id) on delete set null;
create unique index if not exists idx_videos_finais_render_job
  on public.videos_finais (render_job_id);

-- Claims e finalização são definidos depois das tabelas/colunas que usam.
drop function if exists public.claim_render_job(text, text);
create or replace function public.claim_render_job(p_job_id text, p_worker_id text, p_lease_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare v_claimed text;
begin
  if p_job_id is null or p_worker_id is null or length(btrim(p_worker_id)) = 0 then
    return false;
  end if;
  update public.render_jobs
     set status = 'renderizando',
         worker_id = p_worker_id,
         lease_until = now() + make_interval(secs => least(greatest(coalesce(p_lease_seconds, 1800), 1800), 21600)),
         iniciado_em = coalesce(iniciado_em, now()),
         progresso = greatest(progresso, 1)
   where id = p_job_id
     and (status = 'em_fila' or (status = 'renderizando' and (lease_until is null or lease_until < now())))
   returning id into v_claimed;
  return v_claimed is not null;
end;
$$;
revoke all on function public.claim_render_job(text, text, integer) from public, anon, authenticated;
grant execute on function public.claim_render_job(text, text, integer) to service_role;

-- Grava a entrada da biblioteca e fecha o job na mesma transação Postgres.
create or replace function public.complete_render_job(
  p_job_id text,
  p_worker_id text,
  p_user_id uuid,
  p_storage_path text,
  p_arquivo_nome text,
  p_tamanho_bytes bigint,
  p_duracao_segundos numeric,
  p_tempo_render_ms integer,
  p_metricas jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_titulo text;
  v_status text;
  v_worker_id text;
  v_rows integer;
begin
  select user_id, titulo, status, worker_id
    into v_user_id, v_titulo, v_status, v_worker_id
    from public.render_jobs
   where id = p_job_id
   for update;
  if not found or v_user_id is distinct from p_user_id then return false; end if;
  if p_user_id is null
     or p_job_id !~ '^job-[A-Za-z0-9_-]{1,120}$'
     or p_storage_path is null
     or p_storage_path !~ ('^' || p_user_id::text || '/' || p_job_id || '/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.mp4$') then
    return false;
  end if;
  if v_status = 'concluido' then
    return exists (
      select 1 from public.videos_finais
       where render_job_id = p_job_id and user_id = p_user_id and storage_path = p_storage_path
    );
  end if;
  if v_status <> 'renderizando' or v_worker_id is distinct from p_worker_id then return false; end if;

  insert into public.videos_finais (
    user_id, titulo, storage_path, render_job_id, tamanho_bytes,
    duracao_segundos, formato, origem
  ) values (
    v_user_id, v_titulo, p_storage_path, p_job_id, p_tamanho_bytes,
    p_duracao_segundos, 'mp4', 'servidor'
  )
  on conflict (render_job_id) do update set
    titulo = excluded.titulo,
    storage_path = excluded.storage_path,
    tamanho_bytes = excluded.tamanho_bytes,
    duracao_segundos = excluded.duracao_segundos,
    atualizado_em = now()
  where public.videos_finais.user_id = v_user_id;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return false; end if;

  update public.render_jobs
     set status = 'concluido',
         progresso = 100,
         video_url = '/api/videos/by-job/' || p_job_id || '/content',
         arquivo_nome = p_arquivo_nome,
         tamanho_bytes = p_tamanho_bytes,
         duracao_segundos = p_duracao_segundos,
         tempo_render_ms = p_tempo_render_ms,
         metricas = coalesce(p_metricas, '{}'::jsonb),
         erro = null,
         concluido_em = now(),
         worker_id = null,
         lease_until = null
   where id = p_job_id and user_id = v_user_id and worker_id = p_worker_id;
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then
    raise exception using errcode = '40001', message = 'O job perdeu a reserva durante a finalização.';
  end if;
  return true;
end;
$$;
revoke all on function public.complete_render_job(text, text, uuid, text, text, bigint, numeric, integer, jsonb) from public, anon, authenticated;
grant execute on function public.complete_render_job(text, text, uuid, text, text, bigint, numeric, integer, jsonb) to service_role;

create index if not exists idx_videos_finais_user_criado
  on public.videos_finais (user_id, criado_em desc);

drop trigger if exists trg_videos_finais_atualizado_em on public.videos_finais;
create trigger trg_videos_finais_atualizado_em
before update on public.videos_finais
for each row execute function public.estudio_definir_atualizado_em();

alter table public.videos_finais enable row level security;

drop policy if exists "videos_finais_select_own" on public.videos_finais;
create policy "videos_finais_select_own"
  on public.videos_finais for select
  to authenticated
  using (auth.uid() = user_id);

-- Escrita de metadados da biblioteca somente pelo backend service_role.
drop policy if exists "videos_finais_insert_own" on public.videos_finais;
drop policy if exists "videos_finais_update_own" on public.videos_finais;
drop policy if exists "videos_finais_delete_own" on public.videos_finais;

-- ============================================================================
-- BUCKET PRIVADO. O backend usa service_role somente depois de validar o dono;
-- clientes não recebem URLs públicas nem acessam diretamente o bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('videos-finais', 'videos-finais', false, 2147483648, array['video/mp4'])
on conflict (id) do update set public = false;

drop policy if exists "videos_finais_storage_select_own" on storage.objects;
create policy "videos_finais_storage_select_own"
  on storage.objects for select to authenticated
  using (bucket_id = 'videos-finais' and (storage.foldername(name))[1] = auth.uid()::text);

-- Somente leitura direta no Storage para a pasta própria; o fluxo do app usa
-- proxy autenticado e gravação service_role. Não permitir escrita do cliente.
drop policy if exists "videos_finais_storage_insert_own" on storage.objects;
drop policy if exists "videos_finais_storage_update_own" on storage.objects;
drop policy if exists "videos_finais_storage_delete_own" on storage.objects;
-- ============================================================================

-- ============================================================================
-- 7. COTAS DIÁRIAS POR USUÁRIO (server/quotaStore.js)
-- Persistência idempotente de uso diário de renderizações (total e 3D).
-- Escrita exclusiva do backend via service_role (RPC atômica).
-- ============================================================================
create table if not exists public.uso_cotas_diarias (
  user_id uuid not null references auth.users (id) on delete cascade,
  dia date not null,
  total_videos integer not null default 0 check (total_videos >= 0),
  total_3d integer not null default 0 check (total_3d >= 0),
  segundos_3d numeric not null default 0 check (segundos_3d >= 0),
  atualizado_em timestamptz not null default now(),
  primary key (user_id, dia)
);

create index if not exists idx_uso_cotas_diarias_dia
  on public.uso_cotas_diarias (dia);

drop trigger if exists trg_uso_cotas_diarias_atualizado_em on public.uso_cotas_diarias;
create trigger trg_uso_cotas_diarias_atualizado_em
before update on public.uso_cotas_diarias
for each row execute function public.estudio_definir_atualizado_em();

alter table public.uso_cotas_diarias enable row level security;

drop policy if exists "uso_cotas_diarias_select_own" on public.uso_cotas_diarias;
create policy "uso_cotas_diarias_select_own"
  on public.uso_cotas_diarias for select
  to authenticated
  using (auth.uid() = user_id);

-- Sem policies de escrita para anon/authenticated: somente service_role grava.
drop policy if exists "uso_cotas_diarias_insert_own" on public.uso_cotas_diarias;
drop policy if exists "uso_cotas_diarias_update_own" on public.uso_cotas_diarias;
drop policy if exists "uso_cotas_diarias_delete_own" on public.uso_cotas_diarias;

create or replace function public.incrementar_cota_diaria(
  p_user_id uuid,
  p_dia date,
  p_usa_3d boolean,
  p_duracao_segundos numeric
)
returns table (
  total_videos integer,
  total_3d integer,
  segundos_3d numeric
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_duracao numeric := greatest(0, coalesce(p_duracao_segundos, 0));
begin
  if p_user_id is null or p_dia is null then
    raise exception 'p_user_id e p_dia são obrigatórios';
  end if;

  return query
  insert into public.uso_cotas_diarias (
    user_id, dia, total_videos, total_3d, segundos_3d
  ) values (
    p_user_id,
    p_dia,
    1,
    case when coalesce(p_usa_3d, false) then 1 else 0 end,
    case when coalesce(p_usa_3d, false) then v_duracao else 0 end
  )
  on conflict (user_id, dia) do update set
    total_videos = public.uso_cotas_diarias.total_videos + 1,
    total_3d = public.uso_cotas_diarias.total_3d + case when coalesce(p_usa_3d, false) then 1 else 0 end,
    segundos_3d = public.uso_cotas_diarias.segundos_3d + case when coalesce(p_usa_3d, false) then v_duracao else 0 end,
    atualizado_em = now()
  returning
    public.uso_cotas_diarias.total_videos,
    public.uso_cotas_diarias.total_3d,
    public.uso_cotas_diarias.segundos_3d;
end;
$$;
revoke all on function public.incrementar_cota_diaria(uuid, date, boolean, numeric) from public, anon, authenticated;
grant execute on function public.incrementar_cota_diaria(uuid, date, boolean, numeric) to service_role;
