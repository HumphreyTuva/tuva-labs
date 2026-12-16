create table if not exists public.payment_invoices (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  amount_kes integer not null check (amount_kes between 1 and 1000000),
  description text not null,
  client_name text,
  client_email text,
  status text not null default 'pending' check (status in ('pending', 'processing', 'paid', 'failed')),
  phone text,
  merchant_request_id text,
  checkout_request_id text unique,
  mpesa_receipt text,
  result_code integer,
  result_description text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days'),
  paid_at timestamptz
);

create index if not exists payment_invoices_created_at_idx on public.payment_invoices (created_at desc);
alter table public.payment_invoices enable row level security;
revoke all on public.payment_invoices from anon, authenticated;
grant all on public.payment_invoices to service_role;
