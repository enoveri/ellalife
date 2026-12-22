create table ella.google_schedule (
 id boolean primary key default true check(id),
 owner_id uuid not null references neon_auth."user"(id),
 source text not null,
 busy jsonb not null default '[]'::jsonb,
 ignored text[] not null default '{}',
 synced_at timestamptz not null default now(),
 failed boolean not null default false
);
alter table ella.google_schedule enable row level security;
create policy app_schedule on ella.google_schedule for all to ella_app using(true) with check(true);
grant select,insert,update,delete on ella.google_schedule to ella_app;
create function ella.google_clear(a timestamptz,b timestamptz) returns boolean language sql stable as $$
 select not exists(
 select 1 from ella.google_schedule g where g.failed or g.synced_at < now()-interval '10 minutes' or b>g.synced_at+interval '365 days'
 or exists(select from jsonb_array_elements(g.busy) v where not ((v->>'key')=any(g.ignored)) and (v->>'start')::timestamptz<b and (v->>'end')::timestamptz>a)
 )
$$;
grant execute on function ella.google_clear(timestamptz,timestamptz) to ella_app;
