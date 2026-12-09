begin;
alter table public.utveckling
 add column if not exists collection_price_category text,
 add column if not exists collection_price_sqm numeric,
 add column if not exists collection_price_markup numeric;
alter table public.collection_follow_up_2
 add column if not exists collection_price_category text,
 add column if not exists collection_price_sqm numeric,
 add column if not exists collection_price_markup numeric;
grant select,insert,update (collection_price_category,collection_price_sqm,collection_price_markup) on public.utveckling to authenticated;
grant select,insert,update (collection_price_category,collection_price_sqm,collection_price_markup) on public.collection_follow_up_2 to authenticated;
commit;
notify pgrst,'reload schema';
