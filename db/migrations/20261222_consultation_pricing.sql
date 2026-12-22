create table ella.consultation_pricing (
 id boolean primary key default true check(id),
 amount bigint not null default 0 check(amount between 0 and 100000000),
 version uuid not null default gen_random_uuid()
);
insert into ella.consultation_pricing default values;
alter table ella.consultation_pricing enable row level security;
create policy pricing_server on ella.consultation_pricing for all to ella_app using(true) with check(true);
grant select,update on ella.consultation_pricing to ella_app;
