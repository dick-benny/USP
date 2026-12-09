begin;
create table if not exists public.planning_custom_lists(id uuid primary key default gen_random_uuid(),name text not null check(name=btrim(name) and length(name) between 1 and 120 and lower(name) not in ('supplier','todo / kategori','todo/kategori','storlek','sortiment category')));
create unique index if not exists planning_custom_lists_name_ci on public.planning_custom_lists(lower(name));
create table if not exists public.planning_custom_list_values(id uuid primary key default gen_random_uuid(),list_id uuid not null references public.planning_custom_lists(id),name text not null check(name=btrim(name) and length(name) between 1 and 120 and lower(name) not in ('all','alla')),sort_order integer not null default 0,is_active boolean not null default true);
create unique index if not exists planning_custom_values_name_ci on public.planning_custom_list_values(list_id,lower(name));
do $lists$
declare t text;
begin
 foreach t in array array['planning_custom_lists','planning_custom_list_values'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
  execute format('grant select,insert,update on public.%I to authenticated',t);
  execute format('drop policy if exists lists_read on public.%I',t);
  execute format('create policy lists_read on public.%I for select to authenticated using (public.planning_lists_access(false))',t);
  execute format('drop policy if exists lists_insert on public.%I',t);
  execute format('create policy lists_insert on public.%I for insert to authenticated with check (public.planning_lists_access(true))',t);
  execute format('drop policy if exists lists_update on public.%I',t);
  execute format('create policy lists_update on public.%I for update to authenticated using (public.planning_lists_access(true)) with check (public.planning_lists_access(true))',t);
 end loop;
end;
$lists$;
commit;
notify pgrst,'reload schema';
