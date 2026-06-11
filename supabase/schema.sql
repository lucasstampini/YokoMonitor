-- YokoMonitor — schema + seed
-- Rodar no SQL Editor do Supabase.

create table sites (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text not null unique,
  active boolean not null default true,
  status text not null default 'unknown',        -- 'up' | 'down' | 'unknown'
  consecutive_fails int not null default 0,
  last_checked_at timestamptz,
  last_status_change_at timestamptz,
  created_at timestamptz not null default now()
);

create table checks (
  id bigint generated always as identity primary key,
  site_id uuid not null references sites(id) on delete cascade,
  ok boolean not null,
  status_code int,
  response_time_ms int,
  error text,
  checked_at timestamptz not null default now()
);

create index idx_checks_site_time on checks(site_id, checked_at desc);

-- Acesso só pelo server (service role). RLS ligado sem policies = client bloqueado.
alter table sites enable row level security;
alter table checks enable row level security;

-- Seed inicial
insert into sites (name, url) values
  ('YokoTech', 'https://yokotech.com.br'),
  ('Isa Madeu', 'https://isamadeu.pages.dev'),
  ('Celie Doces', 'https://celiedoces.pages.dev');
