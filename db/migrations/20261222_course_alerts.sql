alter table ella.programs add column alert_rules jsonb not null default '{}', add column announced_at timestamptz;
create table ella.course_preferences(
 program_id uuid references ella.programs(id),user_id uuid references neon_auth."user"(id) on delete cascade,
 inbox boolean not null default true,mail boolean not null default true,push boolean not null default true,
 subscribed timestamptz,
 primary key(program_id,user_id));
create table ella.course_delivery(
 id uuid primary key default gen_random_uuid(),program_id uuid references ella.programs(id),user_id uuid references neon_auth."user"(id) on delete cascade,
 event_key text not null,channel text not null,subject text not null,body text not null,path text not null,
 created_at timestamptz default now(),state text not null default 'Queued',attempts integer not null default 0,
 due timestamptz default now(),detail text,unique(program_id,user_id,event_key,channel));
create index course_due on ella.course_delivery(due) where state in ('Queued','Retry','Sending');
alter table ella.course_delivery enable row level security;
alter table ella.course_preferences enable row level security;
create table ella.alert_clock(singleton boolean primary key default true check(singleton), last_run timestamptz not null);
alter table ella.alert_clock enable row level security;
