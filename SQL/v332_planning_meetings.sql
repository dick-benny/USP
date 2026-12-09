-- Planning v332. Run in Supabase SQL Editor before deploying the changed files.
-- Repeatable and additive: no existing Planning data is removed or moved.
begin;

create table if not exists public.planning_meetings (
  id uuid primary key default gen_random_uuid(),
  meeting_at timestamptz not null,
  visitor text not null default '',
  comment text not null default '',
  host_initials text not null default '',
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users(id) on delete set null
);

create index if not exists planning_meetings_meeting_at_id_idx
  on public.planning_meetings (meeting_at, id);

alter table public.planning_meetings enable row level security;

-- Shared authenticated access matches Planning's planning_view_todos model.
drop policy if exists planning_meetings_select_authenticated on public.planning_meetings;
create policy planning_meetings_select_authenticated on public.planning_meetings
  for select to authenticated using (true);

drop policy if exists planning_meetings_insert_authenticated on public.planning_meetings;
create policy planning_meetings_insert_authenticated on public.planning_meetings
  for insert to authenticated with check (created_by = auth.uid());

drop policy if exists planning_meetings_update_authenticated on public.planning_meetings;
create policy planning_meetings_update_authenticated on public.planning_meetings
  for update to authenticated using (true) with check (true);

drop policy if exists planning_meetings_delete_authenticated on public.planning_meetings;
create policy planning_meetings_delete_authenticated on public.planning_meetings
  for delete to authenticated using (true);

revoke all on public.planning_meetings from public, anon, authenticated;
grant select, delete on public.planning_meetings to authenticated;
grant insert (meeting_at, visitor, comment, host_initials, created_by)
  on public.planning_meetings to authenticated;
grant update (meeting_at, visitor, comment, host_initials)
  on public.planning_meetings to authenticated;

commit;
