-- Server-side per-IP limiter for the public amount-entry checkout.
create table if not exists public.payment_rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (key, window_start)
);
alter table public.payment_rate_limits enable row level security;
revoke all on public.payment_rate_limits from anon, authenticated;
grant all on public.payment_rate_limits to service_role;

create or replace function public.consume_payment_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  bucket timestamptz;
  current_hits integer;
begin
  if p_limit < 1 or p_window_seconds < 1 then raise exception 'Invalid rate limit configuration'; end if;
  bucket := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.payment_rate_limits(key, window_start, hits) values (p_key, bucket, 1)
  on conflict (key, window_start) do update set hits = public.payment_rate_limits.hits + 1
  returning hits into current_hits;
  delete from public.payment_rate_limits where window_start < now() - interval '1 day';
  return current_hits <= p_limit;
end;
$$;
revoke all on function public.consume_payment_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_payment_rate_limit(text, integer, integer) to service_role;
