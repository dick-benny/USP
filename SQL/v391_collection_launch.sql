-- STUDIO v391: Collection launch dates, independent from meetings/year.
begin;
alter table public.planning_collection_calendar add column if not exists drop1_date date;
alter table public.planning_collection_calendar add column if not exists drop2_date date;
grant select(drop1_date,drop2_date), update(drop1_date,drop2_date) on public.planning_collection_calendar to authenticated;
commit;
