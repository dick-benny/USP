-- STUDIO v385: new Collections sort below existing Collections.
begin;
alter table public.planning_collection_calendar add column if not exists created_at timestamptz not null default now();
commit;
