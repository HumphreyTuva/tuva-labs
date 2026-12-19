alter table public.payment_invoices
  add column if not exists card_reference text;

create unique index if not exists payment_invoices_card_reference_idx
  on public.payment_invoices (card_reference)
  where card_reference is not null;
