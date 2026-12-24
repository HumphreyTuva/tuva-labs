-- Prevent a Paystack verify request on every client poll.
alter table public.payment_invoices
  add column if not exists card_checked_at timestamptz;

-- An M-Pesa receipt identifies one successful transaction globally.
create unique index if not exists payment_invoices_mpesa_receipt_idx
  on public.payment_invoices (mpesa_receipt)
  where mpesa_receipt is not null;
