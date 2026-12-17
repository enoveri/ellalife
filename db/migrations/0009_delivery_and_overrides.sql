-- Cash on delivery, payer details and Ella's manual overrides.
-- Shop orders can be paid by mobile money or cash on delivery, and always carry
-- a delivery location. Mobile money payments record who paid (number and
-- registered name); the transaction ID becomes optional. Ella can record cash
-- or other payments herself and edit orders and payments; every manual change
-- is written to ella.audit_log.
-- Additive only.

-- Orders: how the member will pay, a delivery fee Ella can set, and her notes.
alter table ella.orders add column if not exists payment_method text not null default 'momo';
alter table ella.orders drop constraint if exists orders_payment_method_check;
alter table ella.orders add constraint orders_payment_method_check check (payment_method in ('momo','cod'));
alter table ella.orders add column if not exists delivery_fee bigint not null default 0;
alter table ella.orders drop constraint if exists orders_delivery_fee_check;
alter table ella.orders add constraint orders_delivery_fee_check check (delivery_fee >= 0 and delivery_fee <= 100000000);
alter table ella.orders add column if not exists admin_note text not null default '';
alter table ella.orders add column if not exists updated_at timestamptz;
alter table ella.orders add column if not exists updated_by uuid;

-- Payments: the payer's registered name, how the money came in, and who recorded it.
alter table ella.payments alter column network drop not null;
alter table ella.payments alter column payer_phone drop not null;
alter table ella.payments alter column transaction_id drop not null;
alter table ella.payments add column if not exists payer_name text not null default '';
alter table ella.payments add column if not exists method text not null default 'momo';
alter table ella.payments drop constraint if exists payments_method_check;
alter table ella.payments add constraint payments_method_check check (method in ('momo','cash','bank','other'));
alter table ella.payments drop constraint if exists payments_momo_network;
alter table ella.payments add constraint payments_momo_network check (method <> 'momo' or network is not null);
alter table ella.payments add column if not exists recorded_by uuid;
alter table ella.payments add column if not exists updated_at timestamptz;
alter table ella.payments add column if not exists updated_by uuid;

-- Who changed what, and when, for every manual change Ella makes.
create table if not exists ella.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor uuid not null,
  entity text not null check (entity in ('order','payment','enrollment')),
  entity_id uuid not null,
  action text not null,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists audit_log_entity on ella.audit_log (entity, entity_id, created_at desc);

alter table ella.audit_log enable row level security;
drop policy if exists ella_audit_log_server on ella.audit_log;
create policy ella_audit_log_server on ella.audit_log for all to ella_app using (true) with check (true);
grant select, insert on ella.audit_log to ella_app;
