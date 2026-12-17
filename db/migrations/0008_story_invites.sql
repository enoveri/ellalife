-- Links Ella can send so people can share a story without an account. Additive only.
-- A personal link works once; a group link works up to 100 times. Both expire.
-- Stories sent through a link still wait for Ella's approval.
create table if not exists ella.story_invites (
  id uuid primary key default gen_random_uuid(),
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{22,64}$'),
  label text not null default '' check (length(label) <= 60),
  single_use boolean not null default true,
  uses int not null default 0 check (uses >= 0),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_by uuid references neon_auth."user"(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists story_invites_recent on ella.story_invites (created_at desc);
alter table ella.testimonials add column if not exists invite_id uuid references ella.story_invites(id) on delete set null;

alter table ella.story_invites enable row level security;
drop policy if exists ella_story_invites_server on ella.story_invites;
create policy ella_story_invites_server on ella.story_invites for all to ella_app using (true) with check (true);
grant select, insert, update, delete on ella.story_invites to ella_app;
