-- STUDIO v374. Prevent new duplicate source links without removing old data.
begin;
create or replace function public.planning_prevent_duplicate_launch_source()
returns trigger language plpgsql security definer set search_path = '' as $guard$
begin
 if new.source_utveckling_id is null then return new; end if;
 if tg_op='UPDATE' then
   if new.source_utveckling_id is not distinct from old.source_utveckling_id then return new; end if;
 end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('planning_launch_source:' || new.source_utveckling_id,0));
 if exists(select 1 from public.lanseringsplan l where l.source_utveckling_id=new.source_utveckling_id and l.id::text is distinct from new.id::text) then
   raise exception 'Produkten finns redan i Lanseringsplan. Ingen ny kopia skapades.' using errcode='23505';
 end if;
 return new;
end;
$guard$;
revoke all on function public.planning_prevent_duplicate_launch_source() from public,anon,authenticated;
drop trigger if exists planning_launch_source_unique on public.lanseringsplan;
create trigger planning_launch_source_unique before insert or update of source_utveckling_id on public.lanseringsplan for each row execute function public.planning_prevent_duplicate_launch_source();
commit;
