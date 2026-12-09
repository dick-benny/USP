-- v398: Five meeting stages. Existing stage 4 stays Price Meeting.
-- Stage 5 is Follow Up 2, displayed before Price Meeting. Safe to rerun.
begin;
lock table public.planning_collection_calendar, public.planning_collection_meetings in share row exclusive mode;
alter table public.planning_collection_meetings drop constraint if exists planning_collection_meetings_stage_check;
alter table public.planning_collection_meetings add constraint planning_collection_meetings_stage_check check(stage between 1 and 5);
create or replace function public.planning_calendar_seed() returns trigger language plpgsql security definer set search_path='' as $seed$
begin
 insert into public.planning_collection_meetings(collection_id,stage) select new.id,n from generate_series(1,5) n;
 return new;
end;
$seed$;
revoke all on function public.planning_calendar_seed() from public,anon,authenticated;
insert into public.planning_collection_meetings(collection_id,stage)
select id,5 from public.planning_collection_calendar
on conflict(collection_id,stage) do nothing;
commit;
