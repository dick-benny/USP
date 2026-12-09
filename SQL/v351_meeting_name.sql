-- Additive and repeatable. Existing meetings are preserved.
begin;
alter table public.planning_collection_plan_items
  add column if not exists meeting_name text not null default '';
commit;
notify pgrst, 'reload schema';
