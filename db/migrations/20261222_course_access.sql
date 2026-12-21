create policy ella_program_server on ella.program_modules for all to ella_app using (true) with check (true);
create policy ella_program_server on ella.lesson_responses for all to ella_app using (true) with check (true);
create policy ella_program_server on ella.alert_clock for all to ella_app using (true) with check (true);
create policy ella_program_server on ella.course_delivery for all to ella_app using (true) with check (true);
create policy ella_program_server on ella.course_preferences for all to ella_app using (true) with check (true);
create view ella.course_recipients with (security_barrier=true) as
select u.id,u."emailVerified",u.banned,
case when u."emailVerified" and not coalesce(u.banned,false) and f.community_email_notifications and exists(select 1 from ella.course_delivery d where d.user_id=f.user_id and d.state='Sending' and d.channel='email') then u.email end as email
from neon_auth."user" u join ella.profiles f on f.user_id=u.id;
revoke all on ella.course_recipients from public,ella_app;
grant select on ella.course_recipients to ella_app;
