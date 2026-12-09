-- STUDIO v372: persistent source ID independent of product name.
-- Text supports the existing source ID regardless of UUID/bigint type.
begin;
alter table public.lanseringsplan add column if not exists source_utveckling_id text;
create index if not exists lanseringsplan_source_utveckling_idx on public.lanseringsplan(source_utveckling_id);
grant select (source_utveckling_id), insert (source_utveckling_id) on public.lanseringsplan to authenticated;
-- Existing row-level policies remain in force. Old rows are not guessed/backfilled.
commit;
