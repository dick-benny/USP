-- v392: Separate B2B launch dates. Existing drop1_date/drop2_date remain B2C.
begin;
alter table public.planning_collection_calendar add column if not exists drop1_b2b_date date;
alter table public.planning_collection_calendar add column if not exists drop2_b2b_date date;
grant select(drop1_b2b_date,drop2_b2b_date), update(drop1_b2b_date,drop2_b2b_date) on public.planning_collection_calendar to authenticated;
commit;
