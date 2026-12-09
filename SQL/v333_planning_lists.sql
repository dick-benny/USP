-- Planning v333. Run as database owner in Supabase SQL Editor before deploying.
-- Additive and repeatable. Existing Planning rows are never renamed or removed.
begin;

create table if not exists public.planning_suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and length(name) between 1 and 120 and lower(name) not in ('all','alla')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.planning_collections (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and length(name) between 1 and 120 and lower(name) not in ('all','alla')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists planning_suppliers_name_ci on public.planning_suppliers (lower(name));
create unique index if not exists planning_collections_name_ci on public.planning_collections (lower(name));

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
  foreach t in array array['planning_suppliers','planning_collections'] loop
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

-- Fixed seed IDs prevent a rerun from recreating a renamed/inactivated seed.
insert into public.planning_suppliers (id,name,sort_order) values
('33300000-0000-4000-8000-000000000001','Anisa',10),
('33300000-0000-4000-8000-000000000002','Dream Home',20),
('33300000-0000-4000-8000-000000000003','Iera Living',30),
('33300000-0000-4000-8000-000000000004','Khanna',40),
('33300000-0000-4000-8000-000000000005','Texti Alpacca',50)
on conflict do nothing;
insert into public.planning_collections (id,name,sort_order) values
('33300000-0000-4000-8000-000000000011','26-FALL',10),
('33300000-0000-4000-8000-000000000012','27-spring',20),
('33300000-0000-4000-8000-000000000013','27-fall',30),
('33300000-0000-4000-8000-000000000014','28-spring',40),
('33300000-0000-4000-8000-000000000015','28-fall',50)
on conflict do nothing;

commit;
