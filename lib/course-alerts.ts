import "server-only";
import { db } from "@/lib/programs";
import { plan } from "./course-plan";
import { sendNotificationPush } from "./notification-push";
import { render } from "./notification-email";
import { after } from "next/server";

export function scheduleAlerts(id: string) {
  after(async () => {
    try {
      await courseAlerts(id);
    } catch {
      console.error("Programme alert processing failed", id);
    }
  });
}
export async function courseAlerts(id: string | null = null) {
  const s = db(),
    now = Date.now();
  const programs = await s`select p.*,
 (select id from ella.programs alt where alt.published and alt.id<>p.id order by alt.created_at desc limit 1) recommendation,
 (select id from ella.program_resources where program_id=p.id and archived_at is null and file_name='Dream-Life-Blueprint.pdf' limit 1) blueprint,
 coalesce((select jsonb_agg(jsonb_build_object('id',id,'day',day,'title',title,'blocks',blocks) order by day,position,id) from ella.program_lessons where program_id=p.id and archived_at is null),'[]') lessons
 from ella.programs p where published and (${id}::uuid is null or p.id=${id}::uuid)`;
  let queued = 0;
  for (const p of programs) {
    const people =
      await s`select f.user_id uid,f.display_name as name,ella.is_admin(f.user_id) as admin,e.enrolled_at joined,
 coalesce(pref.inbox,true) inbox,coalesce(pref.push,true) push,coalesce(pref.mail,true) and f.community_email_notifications and u."emailVerified" as email,pref.subscribed,
 a.done,a.completed,b.saved,b.today as "savedToday"
 from ella.profiles f join ella.course_recipients u on u.id=f.user_id
 left join ella.course_preferences pref on pref.program_id=${p.id} and pref.user_id=f.user_id
 left join ella.program_enrollments e on e.program_id=${p.id} and e.user_id=f.user_id
 left join lateral (select array_agg(g.lesson_id) done,max(g.completed_at) completed from ella.program_progress g join ella.program_lessons l on l.id=g.lesson_id where l.program_id=${p.id} and l.archived_at is null and g.user_id=e.user_id) a on true
 left join lateral (select max(r.updated_at) saved,bool_or(l.day=(now() at time zone 'Africa/Kampala')::date-(e.enrolled_at at time zone 'Africa/Kampala')::date) today from ella.lesson_responses r join ella.program_lessons l on l.id=r.lesson_id where l.program_id=${p.id} and l.archived_at is null and r.user_id=e.user_id) b on true
 where not coalesce(u.banned,false) and (e.user_id is not null or pref.subscribed is not null or ella.is_admin(f.user_id) or ${p.announced_at}::timestamptz>now()-interval '1 day')`;
    const members = people.filter((x) => x.joined);
    const recent = (x: any) => now - new Date(x).valueOf() < 7 * 86400000;
    p.recent = members
      .filter((x) => now - new Date(x.joined).valueOf() < 86400000)
      .map((x) => x.uid);
    p.total = members.length;
    p.stats = [
      members.length + " enrolled",
      members.filter((x) => recent(x.joined)).length + " joined this week",
      members.filter((x) => recent(x.completed) || recent(x.saved)).length +
        " active this week",
      members.filter(
        (x) => p.lessons.length && x.done?.length === p.lessons.length,
      ).length + " completed in total",
    ].join("\n");
    // The welcome series has a dedicated delivery queue. Keep programme alerts independent.
    const events = people.flatMap((x) => plan(p, x, now)).filter(e=>p.id!=="6561d119-fb80-41df-9c41-25dcab8eef9d"||!e.k.startsWith("letter"));
    for (let i = 0; i < events.length; i += 100) {
      const rows = await s`with added as (
 insert into ella.course_delivery(program_id,user_id,event_key,channel,subject,body,path,state)
 select ${p.id}::uuid,uid,k,ch,title,body,path,case when ch='inbox' then 'In app' else 'Queued' end
 from jsonb_to_recordset(${JSON.stringify(events.slice(i, i + 100))}::jsonb) e(uid uuid,k text,ch text,title text,body text,path text)
 on conflict do nothing returning *), posted as (
 insert into ella.community_notifications(user_id,title,body,action_path,email_status)
 select user_id,subject,body,path,'Tracked separately' from added where channel='inbox')
 select count(*) n from added`;
      queued += Number(rows[0].n);
    }
  }
  return { queued, processed: await drain(id) };
}
export async function drain(id: string | null) {
  const s = db();
  const jobs =
    await s`with claim as (select id from ella.course_delivery where state in ('Queued','Retry','Sending') and due<=now() and (${id}::uuid is null or program_id=${id}::uuid) order by due limit 20 for update skip locked),
 moved as (update ella.course_delivery d set state='Sending',due=now()+interval '3 minutes',attempts=attempts+1 from claim where d.id=claim.id returning d.*)
 select m.*,case when split_part(m.event_key,'-',1) in ('daily','incomplete','evening','inactive') then
 not exists(select 1 from ella.program_lessons l where l.program_id=m.program_id and l.archived_at is null and (p.self_paced or m.event_key like 'inactive-%' or l.day=(now() at time zone 'Africa/Kampala')::date-(e.enrolled_at at time zone 'Africa/Kampala')::date)
 and not exists(select 1 from ella.program_progress g where g.lesson_id=l.id and g.user_id=m.user_id))
 or (m.created_at at time zone 'Africa/Kampala')::date<>(now() at time zone 'Africa/Kampala')::date
 or (m.event_key like 'inactive-%' and (exists(select 1 from ella.lesson_responses r join ella.program_lessons l on l.id=r.lesson_id where l.program_id=m.program_id and r.user_id=m.user_id and r.updated_at>m.created_at) or exists(select 1 from ella.program_progress g join ella.program_lessons l on l.id=g.lesson_id where l.program_id=m.program_id and g.user_id=m.user_id and g.completed_at>m.created_at))) else false end stale,
 (select id from ella.program_resources where program_id=m.program_id and file_name='Dream-Again.pdf' and archived_at is null limit 1) workbook,p.published,u.email,u."emailVerified" verified,u.banned,f.community_email_notifications allowed,
 pref.subscribed,pref.mail,pref.push,e.enrolled_at,
 ella.is_admin(m.user_id) as admin
 from moved m join ella.programs p on p.id=m.program_id join ella.course_recipients u on u.id=m.user_id
 left join ella.profiles f on f.user_id=m.user_id
 left join ella.course_preferences pref on pref.program_id=m.program_id and pref.user_id=m.user_id
 left join ella.program_enrollments e on e.program_id=m.program_id and e.user_id=m.user_id`;
  // Claim commits before the restricted view can return an email address.
  const mailUsers=jobs.filter(j=>j.channel==="email").map(j=>j.user_id)
  const addresses=mailUsers.length?await s`select id,email from ella.course_recipients where id=any(${mailUsers}::uuid[])`:[]
  for(const job of jobs)job.email=addresses.find(a=>a.id===job.user_id)?.email
  const start = Date.now();
  for (const j of jobs) {
    let state = "Skipped",
      detail = "";
    const letter = j.event_key.startsWith("letter"),
      admin = /^(admin-|weekly-)/.test(j.event_key);
    try {
      if (Date.now() - start > 35000) {
        await s`update ella.course_delivery set state='Queued',attempts=attempts-1,due=now() where id=${j.id}`;
        continue;
      }
      if (
        j.stale ||
        !j.published ||
        j.banned ||
        Date.now() - new Date(j.created_at).valueOf() > 86400000 ||
        (letter
          ? !j.subscribed
          : admin
            ? !j.admin
            : j.event_key !== "published" && !j.enrolled_at)
      )
        detail = "No longer eligible";
      else if (j.channel === "push" && j.push !== false) {
        const accepted = await sendNotificationPush([], {
          user: j.user_id,
          title: j.subject,
          body: j.body,
          action_path: j.path,
        });
        if (accepted) {
          state = "Accepted";
          detail = accepted + " device(s)";
        } else detail = "No registered device";
      } else if (
        j.channel === "email" && j.email &&
        j.allowed &&
        j.mail !== false &&
        j.verified
      ) {
        const key = process.env.RESEND_API_KEY,
          from = process.env.EMAIL_FROM;
        if (!key || !from) throw Error("Missing sender configuration");
        const msg = render(
          {
            notification_id: j.id,
            email: j.email,
            title: j.subject,
            body: j.body,
            action_path: j.path,
          },
          j.subject,
          true,
          "/programs/" + j.program_id + "#alerts",
          j.workbook &&
            j.enrolled_at &&
            (j.event_key === "welcome" || j.event_key.startsWith("daily-"))
            ? "/api/program-resource/" + j.workbook
            : undefined,
        );
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + key,
            "Content-Type": "application/json",
            "Idempotency-Key": "course-" + j.id,
          },
          body: JSON.stringify({ from, to: [j.email], ...msg }),
          signal: AbortSignal.timeout(7000),
        });
        if (!response.ok) throw Error("Email provider HTTP " + response.status);
        state = "Accepted";
        detail = (await response.json()).id || "";
      } else detail = "Preferences or unverified address";
    } catch (err) {
      state = j.attempts >= 4 ? "Failed" : "Retry";
      detail =
        err instanceof Error &&
        /^(Email provider|Missing sender|Push )/.test(err.message)
          ? err.message
          : "Delivery error";
    }
    await s`update ella.course_delivery set state=${state},detail=${detail},due=now()+interval '15 minutes'*power(2,least(attempts-1,5)) where id=${j.id} and attempts=${j.attempts}`;
  }
  return jobs.length;
}



