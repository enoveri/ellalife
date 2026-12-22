import {syncGoogle} from "@/lib/google-calendar";
import {courseAlerts} from "@/lib/course-alerts";
import {NextRequest, NextResponse} from "next/server";
import {db} from "@/lib/programs";
import {deliverNotifications} from "@/lib/notification-deliver";

// Called every 15 minutes by .github/workflows/reminders.yml.
// Safe to call repeatedly: ella.reminder_log makes every reminder send at most once.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SOON = "70 minutes"; // reminders go out roughly an hour before the start

export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({error: "Not configured"}, {status: 503});
  if (req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({error: "Unauthorized"}, {status: 401});

  await syncGoogle().catch(()=>false);
  const s = db();

  // 1. Program sessions starting soon -> every enrolled member.
  const sessions = await s`with due as (
      select s.id, s.program_id, s.title, s.starts_at, s.venue
      from ella.program_sessions s join ella.programs p on p.id = s.program_id
      where s.cancelled_at is null and p.published and s.starts_at > now() and s.starts_at <= now() + ${SOON}::interval),
    logged as (
      insert into ella.reminder_log (kind, ref, user_id)
      select 'session-soon', d.id::text, e.user_id
      from due d join ella.program_enrollments e on e.program_id = d.program_id
      where ella.user_exists(e.user_id)
      on conflict do nothing returning ref, user_id)
    insert into ella.community_notifications (user_id, title, body, action_path)
    select l.user_id, 'Starting soon: ' || d.title,
      'Today at ' || to_char(d.starts_at at time zone 'Africa/Kampala', 'HH24:MI') || ' (EAT) · ' || d.venue,
      '/programs/' || d.program_id
    from logged l join due d on d.id::text = l.ref
    returning id`;

  // 2. Confirmed consultation appointments starting soon -> the member and the assigned coach.
  const appointments = await s`with due as (
      select a.id, a.consultation_id, a.starts_at, a.venue, c.user_id, c.assigned_to, c.goal_title
      from ella.consultation_appointments a join ella.goal_consultations c on c.id = a.consultation_id
      where a.status = 'Confirmed' and a.starts_at > now() and a.starts_at <= now() + ${SOON}::interval),
    targets as (
      select id, user_id as uid, '/customer/consultations/' || consultation_id as path, starts_at, venue, goal_title from due
      union
      select id, assigned_to, '/studio/consultations/' || consultation_id, starts_at, venue, goal_title from due where assigned_to is not null),
    logged as (
      insert into ella.reminder_log (kind, ref, user_id)
      select 'appointment-soon', t.id::text, t.uid from targets t where ella.user_exists(t.uid)
      on conflict do nothing returning ref, user_id)
    insert into ella.community_notifications (user_id, title, body, action_path)
    select l.user_id, 'Consultation starting soon',
      'Today at ' || to_char(t.starts_at at time zone 'Africa/Kampala', 'HH24:MI') || ' (EAT) · ' || t.venue || ' · ' || t.goal_title,
      t.path
    from logged l join targets t on t.id::text = l.ref and t.uid = l.user_id
    returning id`;

  // 3. Morning summary, once a day from 07:00 EAT, for anyone with something scheduled later today.
  const eatHour = (new Date().getUTCHours() + 3) % 24;
  const digest = eatHour >= 7 && eatHour < 12 ? await s`with today as (
      select e.user_id as uid, s.starts_at
      from ella.program_sessions s join ella.programs p on p.id = s.program_id
      join ella.program_enrollments e on e.program_id = s.program_id
      where s.cancelled_at is null and p.published and s.starts_at > now()
        and (s.starts_at at time zone 'Africa/Kampala')::date = (now() at time zone 'Africa/Kampala')::date
      union all
      select x.uid, a.starts_at
      from ella.consultation_appointments a join ella.goal_consultations c on c.id = a.consultation_id
      cross join lateral (values (c.user_id), (c.assigned_to)) x(uid)
      where x.uid is not null and a.status = 'Confirmed' and a.starts_at > now()
        and (a.starts_at at time zone 'Africa/Kampala')::date = (now() at time zone 'Africa/Kampala')::date),
    agg as (
      select t.uid, count(*)::int as n, min(t.starts_at) as first
      from today t where ella.user_exists(t.uid) group by t.uid),
    logged as (
      insert into ella.reminder_log (kind, ref, user_id)
      select 'daily-digest', ((now() at time zone 'Africa/Kampala')::date)::text, uid from agg
      on conflict do nothing returning user_id)
    insert into ella.community_notifications (user_id, title, body, action_path)
    select l.user_id, 'Today on Ella',
      case when a.n = 1 then 'You have 1 session today, at ' else 'You have ' || a.n || ' sessions today. The first is at ' end
        || to_char(a.first at time zone 'Africa/Kampala', 'HH24:MI') || ' (EAT).',
      '/notifications'
    from logged l join agg a on a.uid = l.user_id
    returning id` : [];

  // Keep the log small.
  await s`delete from ella.reminder_log where sent_at < now() - interval '45 days'`;

  const ids = [...sessions, ...appointments, ...digest].map(r => String(r.id));
  await deliverNotifications(ids, "Ella reminder");
  const courses=await courseAlerts();
  await s`insert into ella.alert_clock(last_run) values(now()) on conflict(singleton) do update set last_run=now()`;return NextResponse.json({courses,sessions: sessions.length, appointments: appointments.length, digest: digest.length});
}


