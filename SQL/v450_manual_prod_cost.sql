begin;
alter table public.utveckling add column if not exists collection_price_prod_cost numeric;
alter table public.collection_follow_up_2 add column if not exists collection_price_prod_cost numeric;
grant select(collection_price_prod_cost),insert(collection_price_prod_cost),update(collection_price_prod_cost) on public.utveckling to authenticated;
grant select(collection_price_prod_cost),insert(collection_price_prod_cost),update(collection_price_prod_cost) on public.collection_follow_up_2 to authenticated;
commit;
notify pgrst,'reload schema';
