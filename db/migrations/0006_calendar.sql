-- Calendar subscription feeds and default meeting links.

-- One private, revocable feed address per person. The token is the only
-- credential for /api/calendar/feed/<token>, so it is long and random.
create table if not exists ella.calendar_feeds (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  token text not null unique check (token ~ '^[A-Za-z0-9_-]{40,}$'),
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
alter table ella.calendar_feeds enable row level security;
drop policy if exists calendar_feeds_app on ella.calendar_feeds;
create policy calendar_feeds_app on ella.calendar_feeds for all to ella_app using (true) with check (true);
grant select, insert, update, delete on ella.calendar_feeds to ella_app;

-- A coach's own reusable meeting room (Zoom personal room, a standing Google
-- Meet link, ...). It pre-fills the link when they schedule something.
alter table ella.profiles add column if not exists meeting_url text;
alter table ella.profiles drop constraint if exists ella_profiles_meeting_url_https;
alter table ella.profiles add constraint ella_profiles_meeting_url_https
  check (meeting_url is null or (meeting_url ~* '^https://' and length(meeting_url) <= 1000));
