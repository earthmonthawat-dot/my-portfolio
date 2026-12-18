-- Only Next.js server routes can access these records. No direct browser grants.
begin;
create table if not exists public.portfolio_records (
 bucket text not null,
 id text not null,
 value jsonb not null,
 created_at timestamptz not null default now(),
 primary key(bucket,id)
);
alter table public.portfolio_records enable row level security;
revoke all on public.portfolio_records from anon,authenticated,public;
grant select,insert,update,delete on public.portfolio_records to service_role;
create index if not exists portfolio_records_age on public.portfolio_records(bucket,created_at);
commit;
