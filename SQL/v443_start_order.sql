begin;
alter table public.utveckling add column if not exists collection_start_order jsonb not null default '[]'::jsonb;
alter table public.collection_follow_up_2 add column if not exists collection_start_order jsonb not null default '[]'::jsonb;
grant select (collection_start_order),insert (collection_start_order),update (collection_start_order) on public.utveckling to authenticated;
grant select (collection_start_order),insert (collection_start_order),update (collection_start_order) on public.collection_follow_up_2 to authenticated;
commit;
notify pgrst,'reload schema';
