-- STUDIO v381: collection year is independent from meeting/calendar year.
begin;
create or replace function public.planning_calendar_guard() returns trigger language plpgsql security definer set search_path='' as $guard$
begin
 perform pg_catalog.pg_advisory_xact_lock(380001);
 if not new.archived and (select count(*) from public.planning_collection_calendar where not archived and id<>new.id)>=4 then raise exception 'Max fyra aktiva Collections. Arkivera en Collection först.'; end if;
 return new;
end;
$guard$;
create or replace function public.planning_calendar_date_guard() returns trigger language plpgsql security definer set search_path='' as $date$
begin
 if new.meeting_date is not null and (new.meeting_date < date '2000-01-01' or new.meeting_date > date '2199-12-31') then raise exception 'Datum måste ligga mellan 2000 och 2199.'; end if;
 return new;
end;
$date$;
revoke all on function public.planning_calendar_guard(),public.planning_calendar_date_guard() from public,anon,authenticated;
commit;
