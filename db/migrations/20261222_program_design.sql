create table ella.program_art(id uuid primary key default gen_random_uuid(),image bytea not null check(octet_length(image)<=3145728));
alter table ella.program_art enable row level security;
create policy ella_art_server on ella.program_art for all to ella_app using(true) with check(true);
alter table ella.programs add column category integer not null default 6 check(category between 0 and 8),add column art_id uuid references ella.program_art(id),add column design_version uuid not null default gen_random_uuid();
update ella.programs set category=8 where id='6561d119-fb80-41df-9c41-25dcab8eef9d';
update ella.programs set category=1 where id='79391519-5bb0-48d3-a921-fc79ea0222a3';
