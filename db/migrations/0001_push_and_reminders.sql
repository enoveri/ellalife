-- Phone push subscriptions and reminder bookkeeping.
-- Additive only: two new tables, nothing existing is changed.

create table if not exists ella.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
create index if not exists push_subscriptions_user on ella.push_subscriptions (user_id);
alter table ella.push_subscriptions enable row level security;
drop policy if exists ella_push_server on ella.push_subscriptions;
create policy ella_push_server on ella.push_subscriptions for all to ella_app using (true) with check (true);

-- One row per reminder sent, so a reminder is never sent twice.
create table if not exists ella.reminder_log (
  kind text not null,
  ref text not null,
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (kind, ref, user_id)
);
alter table ella.reminder_log enable row level security;
drop policy if exists ella_reminder_server on ella.reminder_log;
create policy ella_reminder_server on ella.reminder_log for all to ella_app using (true) with check (true);

grant select, insert, update, delete on ella.push_subscriptions, ella.reminder_log to ella_app;
