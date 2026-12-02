create table if not exists public.user_backups (
  user_id    text primary key,
  snapshot   jsonb not null,
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'user_backups'
  ) then
    alter publication supabase_realtime add table public.user_backups;
  end if;
end $$;

alter table public.user_backups enable row level security;

drop policy if exists "own backup: read"   on public.user_backups;
drop policy if exists "own backup: insert" on public.user_backups;
drop policy if exists "own backup: update" on public.user_backups;

create policy "own backup: read"   on public.user_backups
  for select using (auth.uid()::text = user_id);
create policy "own backup: insert" on public.user_backups
  for insert with check (auth.uid()::text = user_id);
create policy "own backup: update" on public.user_backups
  for update using (auth.uid()::text = user_id) with check (auth.uid()::text = user_id);
