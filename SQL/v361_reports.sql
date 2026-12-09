-- Planning v361. Requires planning_lists_access from v333.
begin;
create table if not exists public.planning_reports (
 id uuid primary key default gen_random_uuid(),
 report_type text not null check (report_type in ('b2c','b2b','result','balance','budget','forecast')),
 year integer not null check (year between 2000 and 2100),
 period integer not null,
 document_name text not null check (length(btrim(document_name)) between 1 and 180),
 url text not null check (length(url) <= 4000 and url ~* '^https://[a-z0-9-]+[.]sharepoint[.]com([/:?#]|$)'),
 created_at timestamptz not null default now(),
 constraint planning_reports_period_check check (
 (report_type in ('b2c','b2b','result','balance') and period between 1 and 12) or
 (report_type = 'budget' and period = 0) or (report_type = 'forecast' and period between 2 and 4)),
 unique (report_type,year,period)
);
alter table public.planning_reports enable row level security;
revoke all on public.planning_reports from public, anon, authenticated;
grant select, delete on public.planning_reports to authenticated;
grant insert (report_type,year,period,document_name,url), update (report_type,year,period,document_name,url) on public.planning_reports to authenticated;
drop policy if exists reports_read on public.planning_reports;
create policy reports_read on public.planning_reports for select to authenticated using (public.planning_lists_access(false));
drop policy if exists reports_insert on public.planning_reports;
create policy reports_insert on public.planning_reports for insert to authenticated with check (public.planning_lists_access(true));
drop policy if exists reports_update on public.planning_reports;
create policy reports_update on public.planning_reports for update to authenticated using (public.planning_lists_access(true)) with check (public.planning_lists_access(true));
drop policy if exists reports_delete on public.planning_reports;
create policy reports_delete on public.planning_reports for delete to authenticated using (public.planning_lists_access(true));
commit;
