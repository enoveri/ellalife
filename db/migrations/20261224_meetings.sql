-- A proposed or rescheduled meeting whose time has passed no longer counts as the goal's meeting,
-- so the member can choose or be offered another. A new proposal comes before an older request.
-- Same columns as before.
create or replace view ella.target_summary with (security_invoker=true) as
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
left join lateral(select * from ella.consultation_appointments where consultation_id=c.id and status<>'Cancelled' and not (status in ('Proposed','Reschedule requested') and ends_at<now())
 order by array_position(array['Proposed','Confirmed','Reschedule requested','Completed'],status),starts_at desc limit 1)a on true
left join lateral(select status from ella.payments where kind='consultation' and ref_id=c.id and user_id=p.user_id order by created_at desc limit 1)pay on true
left join lateral(select * from ella.target_reviews where goal_id=p.id order by created_at desc limit 1)r on true
left join lateral(select count(*)::int total,count(completed_at)::int done,bool_or(completed_at is null and due_date<d.today) late,max(greatest(created_at,completed_at)) changed from (
select created_at,completed_at,due_date from ella.target_milestones where goal_id=p.id
union all select x.created_at,x.completed_at,x.due_date from ella.consultation_actions x join ella.goal_consultations g on g.id=x.consultation_id where g.goal_id=p.id and g.user_id=p.user_id
) steps)t on true;
