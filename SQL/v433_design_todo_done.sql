-- v433: Allow Design ToDo rows to move between ToDo and Done.
-- Existing rows and completion states are preserved. Safe to run again.
begin;
create or replace function public.planning_design_diary_guard() returns trigger
language plpgsql set search_path='' as $todo$
begin
 if new.view_name='PRE DEV' then
  if nullif(btrim(new.beskrivning),'') is null then
   -- Existing empty legacy rows may still change completion state.
   if tg_op='INSERT' then raise exception 'ToDo får inte vara tom.';
   elsif new.beskrivning is distinct from old.beskrivning then raise exception 'ToDo får inte vara tom.';
   end if;
  end if;
  if tg_op='INSERT' then new.created_at=now(); end if;
 end if;
 return new;
end;
$todo$;
drop trigger if exists design_diary_guard on public.planning_view_todos;
create trigger design_diary_guard before insert or update on public.planning_view_todos
for each row execute function public.planning_design_diary_guard();
revoke all on function public.planning_design_diary_guard() from public,anon,authenticated;
commit;
