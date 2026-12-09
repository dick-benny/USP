-- Planning v413. Run as database owner in Supabase SQL Editor before deploying.
-- Additive and repeatable. Existing Planning rows are never renamed or removed.
begin;

create table if not exists public.planning_sizes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and length(name) between 1 and 120 and lower(name) not in ('all','alla')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists planning_sizes_name_ci on public.planning_sizes (lower(name));

do $$
declare t text;
begin
  foreach t in array array['planning_sizes'] loop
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

-- Stable IDs preserve subsequent list edits when rerun.
insert into public.planning_sizes(id,name,sort_order) values
('41300000-0000-4000-8000-000000000001','100x100',10),
('41300000-0000-4000-8000-000000000002','100x160',20),
('41300000-0000-4000-8000-000000000003','130x270',30),
('41300000-0000-4000-8000-000000000004','200x300',40),
('41300000-0000-4000-8000-000000000005','290x350',50)
on conflict do nothing;
commit;
select name,is_active from public.planning_sizes order by sort_order,name;

