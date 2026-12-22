alter table ella.plans add baseline text,add outcome text,add motivation text,add obstacle text,add target_updated timestamptz not null default now(),add reminders boolean not null default true,add share_progress boolean not null default false;
alter table ella.goal_consultations add round_no integer not null default 1,add unique(goal_id,round_no),add report text,add commitments text,add follow_up date,add resource_url text,add resource_title text,add recommended_program uuid references ella.programs(id) on delete set null,add reported_at timestamptz;
alter table ella.consultation_appointments add target_booking boolean default false;
create unique index target_booking_once on ella.consultation_appointments(consultation_id) where target_booking and status<>'Cancelled';
create table ella.target_milestones(id uuid primary key default gen_random_uuid(),goal_id uuid not null references ella.plans on delete cascade,title text not null,due_date date,completed_at timestamptz,created_at timestamptz default now());
create table ella.target_reviews(id uuid primary key default gen_random_uuid(),goal_id uuid not null references ella.plans on delete cascade,percent int check(percent between 0 and 100) not null,blocked boolean not null,created_at timestamptz default now());
create index on ella.target_reviews(goal_id,created_at desc);
create index on ella.target_milestones(goal_id);
alter table ella.target_reviews enable row level security;
alter table ella.target_milestones enable row level security;
create policy server_reviews on ella.target_reviews for all to ella_app using(true) with check(true);
create policy server_milestones on ella.target_milestones for all to ella_app using(true) with check(true);
grant select,insert,update on ella.target_milestones,ella.target_reviews to ella_app;
create view ella.target_summary with (security_invoker=true) as
select p.*,c.id as case_id,c.goal_title,c.round_no,c.status,c.preferred_format,c.fee_ugx,c.follow_up,c.reported_at,c.assigned_to,
a.status as meeting,a.starts_at,pay.status as payment,
(c.id is null or ((c.status='Closed' or coalesce(a.status,'')='Completed') and coalesce(a.status,'') not in ('Proposed','Confirmed','Reschedule requested'))) as can_request,
case when p.completed_at is not null then 100 else coalesce(r.percent,t.done*100/nullif(t.total,0),0)::int end as progress,
t.total,t.done,r.blocked,r.created_at as reviewed,
greatest(p.target_updated,r.created_at,t.changed) as last_activity,
coalesce(t.late or p.target_date<d.today,false) as overdue,
coalesce(c.follow_up<=d.today,false) as follow_due
from ella.plans p cross join (select (now() at time zone 'Africa/Kampala')::date as today) d
left join lateral(select * from ella.goal_consultations where goal_id=p.id and user_id=p.user_id order by round_no desc limit 1)c on true
left join lateral(select * from ella.consultation_appointments where consultation_id=c.id and status<>'Cancelled' order by (status<>'Completed') desc,starts_at desc limit 1)a on true
left join lateral(select status from ella.payments where kind='consultation' and ref_id=c.id and user_id=p.user_id order by created_at desc limit 1)pay on true
left join lateral(select * from ella.target_reviews where goal_id=p.id order by created_at desc limit 1)r on true
left join lateral(select count(*)::int total,count(completed_at)::int done,bool_or(completed_at is null and due_date<d.today) late,max(greatest(created_at,completed_at)) changed from (
select created_at,completed_at,due_date from ella.target_milestones where goal_id=p.id
union all select x.created_at,x.completed_at,x.due_date from ella.consultation_actions x join ella.goal_consultations g on g.id=x.consultation_id where g.goal_id=p.id and g.user_id=p.user_id
) steps)t on true;
grant select on ella.target_summary to ella_app;
-- Run after the previous submission handler has drained
alter table ella.goal_consultations drop constraint goal_consultations_goal_id_key;

