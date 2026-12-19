create table if not exists public.drunk_deck_rooms (
  code text primary key,
  revision integer not null,
  expires_at timestamptz not null,
  room jsonb not null
);

create index if not exists drunk_deck_rooms_expires_at_idx
  on public.drunk_deck_rooms (expires_at);

alter table public.drunk_deck_rooms enable row level security;
revoke all on public.drunk_deck_rooms from anon, authenticated;
grant select, insert, update, delete on public.drunk_deck_rooms to service_role;
