alter table ella.programs add column self_paced boolean not null default false;
create table ella.program_modules (
 id uuid primary key default gen_random_uuid(),
 program_id uuid not null references ella.programs(id),
 title text not null check(length(title) between 1 and 150),
 position integer not null check(position > 0),
 unique(program_id,id)
);
alter table ella.program_lessons
 add column module_id uuid,
 add column position integer not null default 1 check(position>0),
 add column blocks jsonb not null default '[]' check(jsonb_typeof(blocks)='array'),
 add foreign key(program_id,module_id) references ella.program_modules(program_id,id);
create table ella.lesson_responses (
 user_id uuid not null references neon_auth."user"(id) on delete cascade,
 lesson_id uuid not null references ella.program_lessons(id),
 answers jsonb not null check(jsonb_typeof(answers)='object'),
 updated_at timestamptz not null default now(),
 primary key(user_id,lesson_id)
);
alter table ella.lesson_responses enable row level security;
alter table ella.program_modules enable row level security;
