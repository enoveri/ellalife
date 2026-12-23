create table ella.email_series (
 id uuid primary key default gen_random_uuid(), title text not null, event text not null check(event in ('subscribe','programme','consultation')),
 program_id uuid references ella.programs, welcome boolean not null default false, live boolean not null default false,
 created_at timestamptz default now(), version int not null default 1, check(event<>'programme' or program_id is not null));
create unique index one_welcome on ella.email_series(welcome) where welcome;
create table ella.email_steps (
 id uuid primary key default gen_random_uuid(),series_id uuid not null references ella.email_series,
 day int not null check(day between 1 and 3650),subject text not null,body text not null,label text not null,path text not null,unique(series_id,day));
create table ella.email_members (
 series_id uuid references ella.email_series,user_id uuid references neon_auth."user"(id) on delete cascade,
 token uuid unique not null default gen_random_uuid(),opted_at timestamptz not null default now(),started timestamptz,stopped timestamptz,primary key(series_id,user_id));
create table ella.email_jobs (
 id uuid primary key default gen_random_uuid(),step_id uuid references ella.email_steps,series_id uuid,user_id uuid,
 foreign key(series_id,user_id) references ella.email_members on delete cascade,unique(step_id,user_id),
 subject text not null,body text not null,label text not null,path text not null,
 state text not null default 'Queued',attempts int default 0,due timestamptz default now(),created_at timestamptz default now(),accepted timestamptz,
 provider text,checked timestamptz,clicked timestamptz,detail text);
create index email_jobs_due on ella.email_jobs(due) where state in ('Queued','Retry','Sending');
alter table ella.email_series enable row level security;
create policy server_email_series on ella.email_series for all to ella_app using(true) with check(true);
grant select,insert,update on ella.email_series to ella_app;
alter table ella.email_steps enable row level security;
create policy server_email_steps on ella.email_steps for all to ella_app using(true) with check(true);
grant select,insert,update on ella.email_steps to ella_app;
alter table ella.email_members enable row level security;
create policy server_email_members on ella.email_members for all to ella_app using(true) with check(true);
grant select,insert,update on ella.email_members to ella_app;
alter table ella.email_jobs enable row level security;
create policy server_email_jobs on ella.email_jobs for all to ella_app using(true) with check(true);
grant select,insert,update on ella.email_jobs to ella_app;
with seed as (insert into ella.email_series(title,event,program_id,welcome,live) values('Begin With a Dream','subscribe','6561d119-fb80-41df-9c41-25dcab8eef9d',true,true) returning id)
insert into ella.email_steps(series_id,day,subject,body,label,path)
select seed.id,x.* from seed,jsonb_to_recordset($letters$[{"day":1,"subject":"Welcome to Ella. Your journey begins here.","body":"Hello there,\n\nWelcome to Ella — Become What You Imagine!\n\nI am so glad you are here.\n\nElla was created around a simple belief: the life you desire deserves your attention, intention and\neffort.\n\nWhether you are discovering personal development for the first time, trying to become more\nconsistent or simply looking for a fresh start, you have a place here.\n\nWe will explore journaling, scripting, affirmations, vision boards, goal-setting, intentional routines\nand the everyday practices that support personal growth.\n\nBut we will do more than talk about these ideas. We will learn how to put them into practice.\n\nTo begin, here is your free My Dream Life Blueprint.\n\nTake your time with it. Find a quiet moment, get a notebook and answer the questions honestly.\n\nYou do not need to have everything figured out.\n\nYou only need to begin.\n\nWelcome to the journey.\n\nWarmly,\n\nElla\n\nDream it. Write it. Plan it. Become it. Live it.","label":"Download My Dream Life Blueprint","path":"/emails/blueprint"},{"day":2,"subject":"You are allowed to dream beyond where you are","body":"Hello there,\n\nWhen was the last time you gave yourself permission to dream?\nNot just think about your responsibilities, your bills, your deadlines or everything that needs to be\ndone.\n\nBut genuinely think about what you want your life to look like.\n\nSometimes we become so focused on managing the present that we stop giving attention to the\nfuture.\n\nDreaming gives us an opportunity to explore possibilities.\n\nIt helps us ask questions such as:\n\n          What would I love to learn?\n\n          What kind of work would fulfil me?\n\n          What experiences would I like to have?\n\n          What kind of person am I becoming?\n\n          What would a meaningful life look like to me?\n\nToday, try something simple.\n\nWrite down ten things you would love to experience, achieve, create or become.\n\nDo not worry about how you will accomplish them yet.\n\nJust give yourself permission to think.\n\nToday's affirmation:\n\nI am allowed to imagine new possibilities and take steps towards a meaningful future.\n\nKeep dreaming.\n\nElla","label":"Explore Ella","path":"/customer"},{"day":4,"subject":"What you write down, you can begin to work towards","body":"Hello there,\n\nHave you ever had so many thoughts in your mind that it became difficult to decide what to do next?\n\nThis is one reason writing can be such a useful personal development practice.\n\nJournaling gives you space to pause, organise your thoughts and understand yourself better.\n\nYou do not need to write beautifully. You do not need a special journal.\n\nYou can begin with three questions:\n\n       1. What do I want?\n\n       2. Why does it matter to me?\n\n       3. What is one step I can take towards it?\nThat is enough for today's exercise.\n\nAs you continue, you will discover that journaling can become a space for self-discovery, gratitude,\nplanning, reflection and personal growth.\n\nToday's affirmation:\n\nI give my thoughts space, my dreams attention and my intentions direction.\n\nKeep writing.\n\nElla","label":"Open my journal","path":"/customer/journal"},{"day":6,"subject":"A dream needs more than a beautiful picture","body":"Hello there,\n\nVision boards, affirmations and scripting are exciting parts of personal development.\n\nThey can help us explore possibilities, express our intentions and keep our priorities visible.\n\nBut there is something important I want you to remember:\n\nA vision is not a substitute for a plan.\n\nIf you dream of building a successful business, what skills do you need? What do you need to learn?\nWho do you need to serve? What can you begin doing?\n\nIf you want a healthier lifestyle, what daily choices can support that intention?\n\nIf you want to grow professionally, what practical steps will move you forward?\n\nLet your vision inspire you, but let your actions support it.\n\nToday's affirmation:\n\nI am willing to prepare for the future I imagine through the choices I make today.\n\nKeep taking meaningful steps.\n\nElla","label":"Set a target","path":"/customer#goals"},{"day":8,"subject":"Your next chapter begins with one intentional step","body":"Hello there,\n\nI hope your first days with Ella have encouraged you to pause, reflect and think about the life you\nwant to build.\n\nIf there is one message I want you to carry with you, it is this:\n\nYou do not need to change everything at once.\nStart with one meaningful priority.\n\nChoose one habit that supports it.\n\nTake one practical step.\n\nThen continue.\n\nThis is the beginning of intentional living.\n\nAnd because I want you to experience this rather than simply read about it, I would love to invite\nyou to the free 7-Day Dream Again Challenge.\n\nOver seven days, you will explore your current life, rediscover your dreams, identify your values,\nwrite your vision and choose your first steps.\n\nRemember, you can always begin again.\n\nWelcome to your journey of becoming.\n\nElla\n\nDream it. Write it. Plan it. Become it. Live it.","label":"Join the free Dream Again Challenge","path":"/programs/6561d119-fb80-41df-9c41-25dcab8eef9d"}]$letters$::jsonb) x(day int,subject text,body text,label text,path text);
create function ella.series_opt_in() returns trigger language plpgsql as $$
begin
 if new.subscribed is not null and new.mail then
 insert into ella.email_members as m(series_id,user_id,started)
 select id,new.user_id,new.subscribed from ella.email_series where welcome and program_id=new.program_id
 on conflict(series_id,user_id) do update set stopped=null,started=coalesce(m.started,excluded.started);
 else
 update ella.email_members m set stopped=now() from ella.email_series s where s.id=m.series_id and s.welcome and s.program_id=new.program_id and m.user_id=new.user_id and m.stopped is null;
 end if;
 return new;
end $$;
create trigger welcome_choice after insert or update of subscribed,mail on ella.course_preferences for each row execute function ella.series_opt_in();
insert into ella.email_members(series_id,user_id,started)
 select s.id,p.user_id,p.subscribed from ella.course_preferences p join ella.email_series s on s.program_id=p.program_id and s.welcome where p.subscribed is not null and p.mail on conflict do nothing;
create function ella.series_start() returns trigger language plpgsql as $$
declare uid uuid;pid uuid;kind text;
begin
 if tg_table_name='program_enrollments' then uid:=new.user_id;pid:=new.program_id;kind:='programme';
 elsif tg_table_name='goal_consultations' then uid:=new.user_id;kind:='consultation';
 else select user_id into uid from ella.goal_consultations where id=new.consultation_id;kind:='consultation';
 end if;
 update ella.email_members m set started=now() from ella.email_series s where m.series_id=s.id and m.user_id=uid and m.started is null and m.stopped is null and s.live and s.event=kind and (pid is null or s.program_id=pid);
 return new;
end $$;
create trigger programme_series after insert on ella.program_enrollments for each row execute function ella.series_start();
create trigger completed_series after update of status on ella.consultation_appointments for each row when(new.status='Completed' and old.status is distinct from new.status) execute function ella.series_start();
create trigger closed_series after update of status on ella.goal_consultations for each row when(new.status='Closed' and old.status is distinct from new.status) execute function ella.series_start();
create view ella.series_eligible as
select m.user_id,m.series_id,m.started,m.token,f.display_name
from ella.email_members m join ella.email_series s on s.id=m.series_id
join ella.profiles f on f.user_id=m.user_id join neon_auth."user" u on u.id=m.user_id
left join ella.course_preferences p on p.program_id=s.program_id and p.user_id=m.user_id
where s.live and m.stopped is null and m.started is not null and u."emailVerified" and not coalesce(u.banned,false) and f.community_email_notifications
and (s.program_id is null or (coalesce(p.mail,true) and exists(select 1 from ella.programs where id=s.program_id and published)))
and (not s.welcome or p.subscribed is not null)
and (s.event<>'programme' or exists(select 1 from ella.program_enrollments e where e.program_id=s.program_id and e.user_id=m.user_id));
create view ella.series_sending as
select j.id,u.email,e.token from ella.email_jobs j join ella.series_eligible e using(user_id,series_id) join neon_auth."user" u on u.id=j.user_id where j.state='Sending';
grant select on ella.series_eligible,ella.series_sending to ella_app;
