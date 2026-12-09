-- Collection Plan v349. Additive, repeatable; no existing planning data is changed.
begin;
create table if not exists public.planning_collection_plan (
  id uuid primary key default gen_random_uuid(),
  slot integer not null unique check(slot between 1 and 4),
  year integer not null unique check(year between 2000 and 2199),
  name text not null check(length(btrim(name)) between 1 and 80),
  created_at timestamptz not null default now()
);
create table if not exists public.planning_collection_plan_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.planning_collection_plan(id) on delete restrict,
  kind text not null check(kind in ('meeting','activity')),
  month integer not null check(month between 1 and 12),
  week integer,
  text text not null default '',
  image_path text not null default '',
  file_url text not null default '' check(file_url='' or file_url ~ '^https?://'),
  link_name text not null default '',
  comment text not null default '',
  created_at timestamptz not null default now(),
  check ((kind='meeting' and week between 1 and 53 and week is not null) or (kind='activity' and week is null and length(btrim(text))>0)),
  check(file_url='' or length(btrim(link_name))>0)
);
create unique index if not exists collection_plan_one_meeting_month
  on public.planning_collection_plan_items(collection_id,month) where kind='meeting';
create or replace function public.collection_plan_validate_week()
returns trigger language plpgsql set search_path='' as $$
declare y integer; monday date;
begin
  select year into y from public.planning_collection_plan where id=new.collection_id;
  if new.kind='meeting' then
    monday := date_trunc('week',make_date(y,1,4)::timestamp)::date + (new.week-1)*7;
    if extract(isoyear from monday)::integer <> y then raise exception 'Veckan finns inte under valt år'; end if;
    new.month := extract(month from greatest(monday,make_date(y,1,1)))::integer;
  end if;
  return new;
end $$;
drop trigger if exists collection_plan_validate_week on public.planning_collection_plan_items;
create trigger collection_plan_validate_week before insert or update on public.planning_collection_plan_items
for each row execute function public.collection_plan_validate_week();
create or replace function public.collection_plan_lock_year()
returns trigger language plpgsql set search_path='' as $$
begin
  if new.year<>old.year and exists(select 1 from public.planning_collection_plan_items where collection_id=old.id) then
    raise exception 'Året kan inte ändras när Collection innehåller poster';
  end if;
  return new;
end $$;
drop trigger if exists collection_plan_lock_year on public.planning_collection_plan;
create trigger collection_plan_lock_year before update on public.planning_collection_plan for each row execute function public.collection_plan_lock_year();
-- Reuse the active-profile access check introduced by v333.
do $$ declare t text; begin
  foreach t in array array['planning_collection_plan','planning_collection_plan_items'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant select,insert,update,delete on public.%I to authenticated',t);
    execute format('drop policy if exists collection_plan_access on public.%I',t);
    execute format('create policy collection_plan_access on public.%I for all to authenticated using(public.planning_lists_access(false)) with check(public.planning_lists_access(false))',t);
  end loop;
end $$;
commit;
notify pgrst,'reload schema';
