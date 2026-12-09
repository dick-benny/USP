-- v423: retain existing notes in Pre Lansering; separate empty notes for Price.
begin;
alter table public.utveckling add column if not exists collection_price_notes text;
alter table public.collection_follow_up_2 add column if not exists collection_price_notes text;
grant select(collection_price_notes),insert(collection_price_notes),update(collection_price_notes) on public.utveckling to authenticated;
grant select(collection_price_notes),insert(collection_price_notes),update(collection_price_notes) on public.collection_follow_up_2 to authenticated;
commit;
