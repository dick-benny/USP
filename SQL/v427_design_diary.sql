-- v427: Design diary entries are append-only until explicitly deleted.
begin;
create or replace function public.planning_design_diary_guard() returns trigger
language plpgsql set search_path='' as $diary$
begin
 if tg_op='UPDATE' then
  if old.view_name='PRE DEV' or new.view_name='PRE DEV' then
   raise exception 'Sparade Design-anteckningar kan inte ändras. Skapa en ny anteckning.';
  end if;
 elsif new.view_name='PRE DEV' then
  if nullif(btrim(new.beskrivning),'') is null then raise exception 'Anteckningen får inte vara tom.'; end if;
  new.created_at=now();
 end if;
 return new;
end;
$diary$;
drop trigger if exists design_diary_guard on public.planning_view_todos;
create trigger design_diary_guard before insert or update on public.planning_view_todos
for each row execute function public.planning_design_diary_guard();
revoke all on function public.planning_design_diary_guard() from public,anon,authenticated;
commit;
