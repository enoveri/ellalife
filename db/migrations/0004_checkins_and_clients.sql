-- Richer daily check-ins and the coach's client profile. Additive only.

-- A check-in now records how the member is doing. Existing rows keep nulls.
alter table ella.daily_checkins
  add column if not exists mood smallint check (mood between 1 and 5),
  add column if not exists energy smallint check (energy between 1 and 5),
  add column if not exists focus_plan_id uuid references ella.plans(id) on delete set null,
  add column if not exists note text not null default '' check (length(note) <= 1000),
  add column if not exists updated_at timestamptz;

-- Private notes a coach keeps about a client. Never shown to the member.
create table if not exists ella.client_notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references neon_auth."user"(id) on delete cascade,
  author_id uuid not null,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists client_notes_client on ella.client_notes (client_id, created_at desc);
alter table ella.client_notes enable row level security;
drop policy if exists ella_client_notes_server on ella.client_notes;
create policy ella_client_notes_server on ella.client_notes for all to ella_app using (true) with check (true);
grant select, insert, update, delete on ella.client_notes to ella_app;

-- Email and sign-up date for the client profile; admins only (ella_app cannot read neon_auth).
create or replace function ella.client_contact(actor uuid, target uuid) returns table(email text, joined timestamptz)
  language sql stable security definer set search_path to 'pg_catalog' as $$
  select u.email, u."createdAt" from neon_auth."user" u where u.id = target and ella.is_admin(actor)
$$;
revoke all on function ella.client_contact(uuid, uuid) from public;
grant execute on function ella.client_contact(uuid, uuid) to ella_app;
