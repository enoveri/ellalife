create table ella.coaching_slots (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references neon_auth."user"(id),
 starts_at timestamptz not null, ends_at timestamptz not null,
 venue text not null, meeting_url text,
 check (ends_at > starts_at),
 exclude using gist (tstzrange(starts_at, ends_at,'[)') with &&)
);
alter table ella.coaching_slots enable row level security;
create policy studio_slots on ella.coaching_slots for all to ella_app using(true) with check(true);
grant select,insert,delete on ella.coaching_slots to ella_app;
alter table ella.consultation_appointments add constraint stella_busy exclude using gist (tstzrange(starts_at,ends_at,'[)') with &&) where (status in ('Confirmed','Proposed','Reschedule requested'));
