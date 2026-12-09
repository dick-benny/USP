begin;
create table if not exists public.planning_strategy_pricing (
 category_id uuid primary key references public.planning_assortment_categories(id),
 interval_text text not null default '' check (length(interval_text)<=500)
);
alter table public.planning_strategy_pricing enable row level security;
revoke all on public.planning_strategy_pricing from public,anon,authenticated;
grant select,insert,update on public.planning_strategy_pricing to authenticated;
drop policy if exists pricing_read on public.planning_strategy_pricing;
create policy pricing_read on public.planning_strategy_pricing for select to authenticated using (public.planning_lists_access(false));
drop policy if exists pricing_insert on public.planning_strategy_pricing;
create policy pricing_insert on public.planning_strategy_pricing for insert to authenticated with check (public.planning_lists_access(false));
drop policy if exists pricing_update on public.planning_strategy_pricing;
create policy pricing_update on public.planning_strategy_pricing for update to authenticated using (public.planning_lists_access(false)) with check (public.planning_lists_access(false));
commit;
notify pgrst,'reload schema';
