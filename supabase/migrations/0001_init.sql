-- =============================================================
-- Organizador Pessoal — esquema inicial
-- Rode este arquivo inteiro no Supabase: SQL Editor → New query → Run
-- =============================================================

-- ---------- Tipos ----------
create type public.task_priority as enum ('low', 'medium', 'high');

-- ---------- Função utilitária: updated_at automático ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- Perfis (1:1 com auth.users) ----------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 60),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Cria o perfil automaticamente quando um usuário entra pela primeira vez
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Pastas ----------
create table public.folders (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(trim(name)) between 1 and 40),
  color      text not null default '#7c5cff' check (color ~ '^#[0-9a-fA-F]{6}$'),
  icon       text not null default 'folder' check (char_length(icon) between 1 and 40),
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index folders_user_idx on public.folders (user_id, position, created_at);

create trigger folders_updated_at
  before update on public.folders
  for each row execute function public.set_updated_at();

-- ---------- Tarefas ----------
create table public.tasks (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  folder_id    uuid not null references public.folders (id) on delete cascade,
  title        text not null check (char_length(trim(title)) between 1 and 200),
  description  text check (description is null or char_length(description) <= 2000),
  priority     public.task_priority not null default 'medium',
  due_date     date,
  due_time     time,
  -- Repete todo dia: a marcação vale por 12 horas (ver src/features/tasks/daily.ts)
  daily        boolean not null default false,
  completed    boolean not null default false,
  completed_at timestamptz,
  position     integer not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint tasks_time_requires_date check (due_time is null or due_date is not null)
);

create index tasks_folder_idx on public.tasks (folder_id, completed);
create index tasks_user_idx on public.tasks (user_id);

create trigger tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Grava o horário da marcação (usada também nos itens do checklist).
-- Os gatilhos usam "update of completed": disparam sempre que o app envia esse campo, inclusive ao
-- remarcar uma tarefa diária cuja marcação expirou, e nunca ao editar título, prazo etc.
create or replace function public.set_completed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.completed_at = case when new.completed then now() else null end;
  return new;
end;
$$;

create trigger tasks_completed_at
  before insert or update of completed on public.tasks
  for each row execute function public.set_completed_at();

-- ---------- Subtarefas / checklist ----------
create table public.subtasks (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_id    uuid not null references public.tasks (id) on delete cascade,
  title      text not null check (char_length(trim(title)) between 1 and 200),
  completed  boolean not null default false,
  completed_at timestamptz,
  position   integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index subtasks_task_idx on public.subtasks (task_id, position);
create index subtasks_user_idx on public.subtasks (user_id);

create trigger subtasks_updated_at
  before update on public.subtasks
  for each row execute function public.set_updated_at();

create trigger subtasks_completed_at
  before insert or update of completed on public.subtasks
  for each row execute function public.set_completed_at();

-- ---------- Resumo das pastas (contagem de tarefas) ----------
-- Tarefa diária marcada há 12 horas ou mais volta a contar como pendente
-- security_invoker: a view respeita o RLS de quem consulta
create view public.folder_summaries
with (security_invoker = on) as
select
  f.*,
  count(t.id)::int as total_tasks,
  (count(t.id) filter (
    where not t.completed or (t.daily and t.completed_at <= now() - interval '12 hours')
  ))::int as pending_tasks
from public.folders f
left join public.tasks t on t.folder_id = f.id
group by f.id;

-- =============================================================
-- Segurança: RLS — cada pessoa só enxerga e altera o que é dela
-- =============================================================
alter table public.profiles enable row level security;
alter table public.folders  enable row level security;
alter table public.tasks    enable row level security;
alter table public.subtasks enable row level security;

create policy "profiles: dono lê"      on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles: dono altera"  on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "folders: dono gerencia" on public.folders for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "tasks: dono gerencia" on public.tasks for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.folders f where f.id = folder_id and f.user_id = (select auth.uid()))
  );

create policy "subtasks: dono gerencia" on public.subtasks for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.tasks t where t.id = task_id and t.user_id = (select auth.uid()))
  );

-- Permissões explícitas (só usuários logados; visitantes anônimos não têm acesso)
revoke all on public.profiles, public.folders, public.tasks, public.subtasks, public.folder_summaries from anon;
grant select, update                 on public.profiles         to authenticated;
grant select, insert, update, delete on public.folders          to authenticated;
grant select, insert, update, delete on public.tasks            to authenticated;
grant select, insert, update, delete on public.subtasks         to authenticated;
grant select                         on public.folder_summaries to authenticated;
