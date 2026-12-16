-- Manual mobile money payments.
-- Members send money to the MTN / Airtel number set in Studio, then submit the
-- transaction ID; an admin confirms it, which unlocks what was paid for.
-- Additive only.

-- Single-row table with the numbers members pay to.
create table if not exists ella.payment_settings (
  id boolean primary key default true check (id),
  mtn_number text not null default '',
  mtn_name text not null default '',
  airtel_number text not null default '',
  airtel_name text not null default '',
  instructions text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into ella.payment_settings (id) values (true) on conflict do nothing;

-- One row per submitted transaction ID.
-- kind/ref_id: 'program' -> ella.programs.id, 'consultation' -> ella.goal_consultations.id, 'order' -> ella.orders.id
create table if not exists ella.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id),
  kind text not null check (kind in ('program','consultation','order')),
  ref_id uuid not null,
  amount_ugx bigint not null check (amount_ugx > 0),
  network text not null check (network in ('MTN','Airtel')),
  payer_phone text not null,
  transaction_id text not null,
  status text not null default 'Submitted' check (status in ('Submitted','Confirmed','Rejected')),
  review_note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid
);
create index if not exists payments_status on ella.payments (status, created_at desc);
create index if not exists payments_ref on ella.payments (kind, ref_id, user_id);
-- A transaction ID can only be used once (unless it was rejected).
create unique index if not exists payments_transaction_once on ella.payments (network, upper(transaction_id)) where status <> 'Rejected';
-- At most one payment awaiting review per item and member.
create unique index if not exists payments_one_open on ella.payments (kind, ref_id, user_id) where status = 'Submitted';

alter table ella.payment_settings enable row level security;
drop policy if exists ella_payment_settings_server on ella.payment_settings;
create policy ella_payment_settings_server on ella.payment_settings for all to ella_app using (true) with check (true);
alter table ella.payments enable row level security;
drop policy if exists ella_payments_server on ella.payments;
create policy ella_payments_server on ella.payments for all to ella_app using (true) with check (true);
grant select, insert, update, delete on ella.payment_settings, ella.payments to ella_app;

-- Consultation fee set by the coach per consultation (null = no charge).
alter table ella.goal_consultations add column if not exists fee_ugx bigint
  check (fee_ugx is null or (fee_ugx > 0 and fee_ugx <= 100000000));
