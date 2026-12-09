-- Run before deploying v353. Existing rows/items and names are preserved.
begin;
alter table public.planning_collection_plan
  add column if not exists season text check(season in ('SPRING','FALL'));
alter table public.planning_collection_plan
  drop constraint if exists planning_collection_plan_year_key;
create unique index if not exists collection_plan_year_season_unique
  on public.planning_collection_plan(year,season);
-- Legacy rows intentionally retain NULL until their season is chosen in the UI.
create or replace function public.collection_plan_limit_three()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(352,1);
  if (select count(*) from public.planning_collection_plan)>=4 then
    raise exception 'Max fyra Collections kan visas. Ta bort en Collection innan du skapar en ny.';
  end if;
  return new;
end $$;
commit;
notify pgrst,'reload schema';
