-- Planning v358: allow Collections administered in Settings > Listor.
-- Run in Supabase SQL Editor for the Planning project.
-- Removes only the obsolete fixed-value check reported by PostgreSQL.
-- No rows, Collection values, permissions or other constraints are changed.
-- The dropdown continues to use active entries from planning_collections.
begin;

alter table public.utveckling
  drop constraint if exists utveckling_collection_check;

commit;
