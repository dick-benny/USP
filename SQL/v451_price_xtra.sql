begin;
alter table public.utveckling add column if not exists collection_price_xtra numeric not null default 2;
alter table public.collection_follow_up_2 add column if not exists collection_price_xtra numeric not null default 2;
grant select(collection_price_xtra),insert(collection_price_xtra),update(collection_price_xtra) on public.utveckling to authenticated;
grant select(collection_price_xtra),insert(collection_price_xtra),update(collection_price_xtra) on public.collection_follow_up_2 to authenticated;
commit;
notify pgrst,'reload schema';
