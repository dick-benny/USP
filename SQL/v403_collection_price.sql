-- v403: new text fields; old columns/data remain untouched.
begin;
alter table public.utveckling add column if not exists collection_price_size text;
alter table public.utveckling add column if not exists collection_price_text text;
-- Keep transfer tables compatible so all values survive moves.
alter table public.collection_follow_up_2 add column if not exists collection_price_size text;
alter table public.collection_follow_up_2 add column if not exists collection_price_text text;
grant select(collection_price_size,collection_price_text),insert(collection_price_size,collection_price_text),update(collection_price_size,collection_price_text) on public.utveckling to authenticated;
commit;
