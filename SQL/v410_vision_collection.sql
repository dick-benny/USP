-- v410: Collection filtering in Collection Vision (shared with Design).
begin;
alter table public.pre_dev add column if not exists collection text;
alter table public.pre_dev add column if not exists product_drop text;
grant select(collection,product_drop),insert(collection,product_drop),update(collection,product_drop) on public.pre_dev to authenticated;
commit;
