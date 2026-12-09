-- STUDIO v380: new simplified Collection Plan.
-- DELETES ALL OLD COLLECTION PLAN ROWS AND ITEMS, as requested.
-- Other Planning tables are not affected. New calendar data survives reruns.
begin;
delete from public.planning_collection_plan_items;
delete from public.planning_collection_plan;
create table if not exists public.planning_collection_calendar (
 id uuid primary key default gen_random_uuid(),
 year integer not null check(year between 2000 and 2199),
 season text not null check(season in ('SPRING','FALL')),
 color text not null check(color ~ '^#[0-9a-fA-F]{6}$'),
 archived boolean not null default false,
 unique(year,season)
);
create table if not exists public.planning_collection_meetings (
 id uuid primary key default gen_random_uuid(),
 collection_id uuid not null references public.planning_collection_calendar(id) on delete cascade,
 stage integer not null check(stage between 1 and 4),
 meeting_date date,
 comment text not null default '' check(length(comment)<=10000),
 unique(collection_id,stage)
);
create or replace function public.planning_calendar_guard() returns trigger language plpgsql security definer set search_path='' as $guard$
begin
 perform pg_catalog.pg_advisory_xact_lock(380001);
 if not new.archived and (select count(*) from public.planning_collection_calendar where not archived and id<>new.id)>=4 then raise exception 'Max fyra aktiva Collections. Arkivera en Collection först.'; end if;
 if tg_op='UPDATE' and new.year<>old.year and exists(select 1 from public.planning_collection_meetings where collection_id=new.id and meeting_date is not null) then raise exception 'Ta bort mötesdatumen innan du ändrar år.'; end if;
 return new;
end;
$guard$;
create or replace function public.planning_calendar_seed() returns trigger language plpgsql security definer set search_path='' as $seed$
begin
 insert into public.planning_collection_meetings(collection_id,stage) select new.id,n from generate_series(1,4) n;
 return new;
end;
$seed$;
create or replace function public.planning_calendar_date_guard() returns trigger language plpgsql security definer set search_path='' as $date$
declare y integer;
begin
 perform pg_catalog.pg_advisory_xact_lock(380001);
 select year into y from public.planning_collection_calendar where id=new.collection_id;
 if new.meeting_date is not null and extract(year from new.meeting_date)::integer<>y then raise exception 'Datumet måste ligga inom Collectionens år.'; end if;
 return new;
end;
$date$;
drop trigger if exists calendar_guard on public.planning_collection_calendar;
create trigger calendar_guard before insert or update on public.planning_collection_calendar for each row execute function public.planning_calendar_guard();
drop trigger if exists calendar_seed on public.planning_collection_calendar;
create trigger calendar_seed after insert on public.planning_collection_calendar for each row execute function public.planning_calendar_seed();
drop trigger if exists calendar_date_guard on public.planning_collection_meetings;
create trigger calendar_date_guard before update on public.planning_collection_meetings for each row execute function public.planning_calendar_date_guard();
revoke all on function public.planning_calendar_guard(), public.planning_calendar_seed(), public.planning_calendar_date_guard() from public,anon,authenticated;
alter table public.planning_collection_calendar enable row level security;
alter table public.planning_collection_meetings enable row level security;
revoke all on public.planning_collection_calendar,public.planning_collection_meetings from public,anon,authenticated;
grant select,delete on public.planning_collection_calendar to authenticated;
grant insert(year,season,color),update(year,season,color,archived) on public.planning_collection_calendar to authenticated;
grant select on public.planning_collection_meetings to authenticated;
grant update(meeting_date,comment) on public.planning_collection_meetings to authenticated;
drop policy if exists calendar_access on public.planning_collection_calendar;
create policy calendar_access on public.planning_collection_calendar for all to authenticated using(public.planning_lists_access(false)) with check(public.planning_lists_access(false));
drop policy if exists meeting_read on public.planning_collection_meetings;
create policy meeting_read on public.planning_collection_meetings for select to authenticated using(public.planning_lists_access(false));
drop policy if exists meeting_update on public.planning_collection_meetings;
create policy meeting_update on public.planning_collection_meetings for update to authenticated using(public.planning_lists_access(false)) with check(public.planning_lists_access(false));
commit;
