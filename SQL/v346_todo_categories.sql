-- Planning v346. Run as database owner in Supabase SQL Editor before deploying.
-- Additive and repeatable. Existing Planning rows are never renamed or removed.
begin;

create table if not exists public.planning_todo_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and length(name) between 1 and 120 and lower(name) not in ('all','alla')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists planning_todo_categories_name_ci on public.planning_todo_categories (lower(name));

-- Read the same server-stored profile authority used by Planning auth.js.
-- to_jsonb supports the existing is_admin/admin/role variants without assuming optional columns exist.
create or replace function public.planning_lists_access(require_admin boolean default false)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.planning_users u
    where u.id = (select auth.uid())
      and coalesce(to_jsonb(u)->>'is_active', 'true') <> 'false'
      and (not require_admin or
        to_jsonb(u)->>'is_admin' = 'true' or
        to_jsonb(u)->>'admin' = 'true' or
        lower(btrim(coalesce(to_jsonb(u)->>'role', ''))) in ('admin','administrator','superadmin'))
  );
$$;
revoke all on function public.planning_lists_access(boolean) from public, anon;
grant execute on function public.planning_lists_access(boolean) to authenticated;

do $$
declare t text;
begin
  foreach t in array array['planning_todo_categories'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant insert (name,sort_order,is_active), update (name,sort_order,is_active) on public.%I to authenticated', t);
    execute format('drop policy if exists lists_read on public.%I', t);
    execute format('create policy lists_read on public.%I for select to authenticated using (public.planning_lists_access(false))', t);
    execute format('drop policy if exists lists_insert on public.%I', t);
    execute format('create policy lists_insert on public.%I for insert to authenticated with check (public.planning_lists_access(true))', t);
    execute format('drop policy if exists lists_update on public.%I', t);
    execute format('create policy lists_update on public.%I for update to authenticated using (public.planning_lists_access(true)) with check (public.planning_lists_access(true))', t);
    -- Restrictive gates also protect these tables if another permissive policy exists.
    execute format('drop policy if exists lists_read_gate on public.%I', t);
    execute format('create policy lists_read_gate on public.%I as restrictive for select to authenticated using (public.planning_lists_access(false))', t);
    execute format('drop policy if exists lists_insert_gate on public.%I', t);
    execute format('create policy lists_insert_gate on public.%I as restrictive for insert to authenticated with check (public.planning_lists_access(true))', t);
    execute format('drop policy if exists lists_update_gate on public.%I', t);
    execute format('create policy lists_update_gate on public.%I as restrictive for update to authenticated using (public.planning_lists_access(true)) with check (public.planning_lists_access(true))', t);
  end loop;
end $$;

-- Stable IDs preserve renamed/inactivated categories on repeated migration runs.
insert into public.planning_todo_categories (id,name,sort_order) values
('34600000-0000-4000-8000-000000000001','Privat',10),
('34600000-0000-4000-8000-000000000002','Todo Planning',20),
('34600000-0000-4000-8000-000000000003','Info',30),
('34600000-0000-4000-8000-000000000004','Shopify',40),
('34600000-0000-4000-8000-000000000005','Butler',50),
('34600000-0000-4000-8000-000000000006','Marknad',60)
on conflict do nothing;
commit;
notify pgrst, 'reload schema';
