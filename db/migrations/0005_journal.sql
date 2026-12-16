-- Private reflection journal. Additive only.
-- Entries are private to the member; shared_at is set only when the member
-- chooses "Share with Ella", and only shared entries are shown to admins.
create table if not exists ella.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  title text not null default '' check (length(title) <= 150),
  body text not null check (length(body) between 1 and 20000),
  prompt text not null default '' check (length(prompt) <= 300),
  plan_id uuid references ella.plans(id) on delete set null,
  shared_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists journal_entries_user on ella.journal_entries (user_id, created_at desc);
create index if not exists journal_entries_shared on ella.journal_entries (user_id, shared_at desc) where shared_at is not null;
alter table ella.journal_entries enable row level security;
drop policy if exists ella_journal_server on ella.journal_entries;
create policy ella_journal_server on ella.journal_entries for all to ella_app using (true) with check (true);
grant select, insert, update, delete on ella.journal_entries to ella_app;
