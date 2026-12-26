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
  tamanho_bytes bigint,
  duracao_segundos numeric,
  formato text not null default 'mp4',
  origem text not null default 'servidor',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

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

drop policy if exists "videos_finais_insert_own" on public.videos_finais;
create policy "videos_finais_insert_own"
  on public.videos_finais for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "videos_finais_update_own" on public.videos_finais;
create policy "videos_finais_update_own"
  on public.videos_finais for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "videos_finais_delete_own" on public.videos_finais;
create policy "videos_finais_delete_own"
  on public.videos_finais for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- NOTA SOBRE STORAGE (configurar manualmente no painel do Supabase):
-- Crie um bucket PRIVADO chamado 'videos-finais' e policies onde a pasta raiz
-- seja o UUID do usuário: (storage.foldername(name))[1] = auth.uid()::text
-- ============================================================================
