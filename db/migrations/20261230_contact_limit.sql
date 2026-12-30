-- Counts recent contact messages so the inbox can't be flooded. Holds no message, name, email or readable address, and rows go after two days.
create table if not exists ella.contact_sends (
  id uuid primary key default gen_random_uuid(),
  place text not null,
  sender text not null,
  created_at timestamptz not null default now()
);
create index if not exists contact_sends_recent on ella.contact_sends (created_at);
alter table ella.contact_sends enable row level security;
drop policy if exists ella_contact_server on ella.contact_sends;
create policy ella_contact_server on ella.contact_sends for all to ella_app using (true) with check (true);
grant select, insert, delete on ella.contact_sends to ella_app;
