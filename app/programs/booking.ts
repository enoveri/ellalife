"use server";
import { syncGoogle } from "@/lib/google-calendar";
import { db, uuid, roomAccess, field } from "@/lib/programs";
import { localEstimate } from "@/components/course-card";
import {
  consultationPrice,
  customer,
  sendConsultationEmails,
} from "@/lib/consultations";
import { after } from "next/server";
import { revalidatePath } from "next/cache";

export async function availability(program: string, consultation?: string) {
  const user = await customer();
  if (consultation) {
    if (
      !(
        await db()`select 1 from ella.target_summary g where g.case_id=${uuid(consultation)}::uuid and g.user_id=${user.id}::uuid and g.completed_at is null and not g.can_request and (g.meeting is null or g.meeting='Reschedule requested') and g.preferred_format<>'Written guidance' and (g.fee_ugx is null or g.payment='Confirmed')`
      ).length
    )
      throw Error("Unavailable");
  } else if (!(await roomAccess(user.id, uuid(program))))
    throw Error("Enrol first");
  if (!(await syncGoogle())) throw Error("Schedule unavailable");
  const rows =
    await db()`select s.id,s.starts_at,s.ends_at,s.venue from ella.coaching_slots s
 where s.starts_at>now() and ella.google_clear(s.starts_at,s.ends_at)
 and not exists(select 1 from ella.consultation_appointments a where a.status in ('Proposed','Confirmed','Reschedule requested') and a.starts_at<s.ends_at and a.ends_at>s.starts_at)
 and not exists(select 1 from ella.program_sessions a where a.cancelled_at is null and a.starts_at<s.ends_at and a.ends_at>s.starts_at)
 order by s.starts_at`;
  const rate = consultation
    ? { amount: 0, version: "existing" }
    : await consultationPrice();
  return {
    rate: { ...rate, estimate: await localEstimate(rate.amount) },
    rows: rows.map((s) => ({
      id: String(s.id),
      start: new Date(s.starts_at).toISOString(),
      end: new Date(s.ends_at).toISOString(),
      venue: String(s.venue),
    })),
  };
}

export async function book(f: FormData) {
  const user = await customer(),
    consultation = field(f, "consultation", 40),
    program = consultation ? "" : uuid(f.get("program")),
    slot = uuid(f.get("slot")),
    topic = field(f, "topic", 1000);
  if (
    !f.has("consent") ||
    (!consultation && (!topic || !(await roomAccess(user.id, program))))
  )
    return { error: "Please check your enrolment, topic and consent." };
  const conflict = {
    error: "That time is no longer available. Please choose another.",
  };
  try {
    if (!(await syncGoogle(true)))
      return { error: "Calendar unavailable. Please try again shortly." };
    // Claim the interval and create the plan, appointment and inbox notices in one database statement.
    // A meeting the member asked to move is replaced: it is cancelled, its time reopens, and if the
    // new time turns out to be taken the last query fails and everything stays as it was.
    const s = db();
    const [saved] = consultation
      ? (
          await s.transaction([
            s`with old as (
 update ella.consultation_appointments a set status='Cancelled' from ella.goal_consultations c
 where c.id=a.consultation_id and c.id=${uuid(consultation)}::uuid and c.user_id=${user.id}::uuid and a.status='Reschedule requested'
 returning a.*,c.assigned_to
 ) insert into ella.coaching_slots(owner_id,starts_at,ends_at,venue,meeting_url)
 select assigned_to,starts_at,ends_at,venue,meeting_url from old where target_booking and assigned_to is not null and starts_at>now() on conflict do nothing`,
            s`with claimed as (
 delete from ella.coaching_slots s using ella.target_summary g
 where g.case_id=${uuid(consultation)}::uuid and g.user_id=${user.id}::uuid and g.completed_at is null and not g.can_request and g.meeting is null and g.preferred_format<>'Written guidance' and (g.fee_ugx is null or g.payment='Confirmed')
 and ella.google_clear(s.starts_at,s.ends_at) and s.id=${slot}::uuid and s.starts_at>now()
 and not exists(select 1 from ella.program_sessions a where a.cancelled_at is null and a.starts_at<s.ends_at and a.ends_at>s.starts_at)

 returning s.*
 ), consult as (
 update ella.goal_consultations c set assigned_to=s.owner_id,status=case when c.status='Submitted' then 'In review' else c.status end,updated_at=now()
 from claimed s where c.id=${uuid(consultation)}::uuid returning c.*
 ), appointment as (
 insert into ella.consultation_appointments(consultation_id,starts_at,ends_at,venue,meeting_url,status,target_booking)
 select c.id,s.starts_at,s.ends_at,s.venue,s.meeting_url,'Confirmed',true from consult c cross join claimed s returning *
 ), alerts as (
 insert into ella.community_notifications(user_id,title,body,action_path,appointment_id)
 select v.uid,'One-on-one confirmed', case when v.path like '/studio/%' then coalesce((select display_name from ella.profiles where user_id=c.user_id),'Ella member')||' · ' else '' end||'Session booked for '||to_char(a.starts_at at time zone 'Africa/Kampala','DD Mon YYYY HH24:MI')||' EAT. Open your consultation for details.',v.path||c.id::text,a.id
 from appointment a join consult c on c.id=a.consultation_id cross join lateral (values (c.user_id,'/customer/consultations/'),(c.assigned_to,'/studio/consultations/')) as v(uid,path) returning id
 ) select consultation_id,(select json_agg(id) from alerts) as notices from appointment`,
            s`select 1/count(*) from ella.consultation_appointments where consultation_id=${uuid(consultation)}::uuid and status='Confirmed' and starts_at>now()`,
          ])
        )[1]
      : await s`with claimed as (
 delete from ella.coaching_slots s using ella.programs p,ella.program_enrollments e,ella.consultation_pricing rate
 where rate.id and rate.version::text=${field(f, "quote", 40)} and p.id=${program}::uuid and e.program_id=p.id and e.user_id=${user.id}::uuid
 and ella.google_clear(s.starts_at,s.ends_at) and s.id=${slot}::uuid and s.starts_at>now()
 and not exists(select 1 from ella.program_sessions a where a.cancelled_at is null and a.starts_at<s.ends_at and a.ends_at>s.starts_at)
 returning s.*,nullif(rate.amount,0) as charge,p.title as program_title
 ), goal as (
 insert into ella.plans(user_id,title,next_action,target_date)
 select ${user.id}::uuid,left('One-on-one · '||program_title,120),'Meet Stella for a one-on-one session',(starts_at at time zone 'Africa/Kampala')::date from claimed returning *
 ), consult as (
 insert into ella.goal_consultations(goal_id,user_id,goal_title,goal_next_action,goal_target_date,category,context,desired_support,preferred_format,status,assigned_to,fee_ugx)
 select g.id,g.user_id,g.title,g.next_action,g.target_date,'Personal growth',s.program_title,${topic},case when s.meeting_url is null then 'Physical consultation' else 'Online consultation' end,'In review',s.owner_id,s.charge from goal g cross join claimed s returning *
 ), appointment as (
 insert into ella.consultation_appointments(consultation_id,starts_at,ends_at,venue,meeting_url,status)
 select c.id,s.starts_at,s.ends_at,s.venue,s.meeting_url,'Confirmed' from consult c cross join claimed s returning *
 ), alerts as (
 insert into ella.community_notifications(user_id,title,body,action_path,appointment_id)
 select v.uid,'One-on-one confirmed', case when v.path like '/studio/%' then coalesce((select display_name from ella.profiles where user_id=c.user_id),'Ella member')||' · ' else '' end||'Session booked for '||to_char(a.starts_at at time zone 'Africa/Kampala','DD Mon YYYY HH24:MI')||' EAT. Open your consultation for details.',v.path||c.id::text,a.id
 from appointment a join consult c on c.id=a.consultation_id cross join lateral (values (c.user_id,'/customer/consultations/'),(c.assigned_to,'/studio/consultations/')) as v(uid,path) returning id
 ) select consultation_id,(select json_agg(id) from alerts) as notices from appointment`;
    if (!saved) {
      if (
        !consultation &&
        (await consultationPrice()).version !== f.get("quote")
      )
        return {
          error:
            "The fee changed. Please review the updated price and choose your time again.",
        };
      return conflict;
    }
    after(async () => {
      await sendConsultationEmails(
        saved.notices.map((id: string) => ({ id })),
        "One-on-one confirmed",
      );
    });
    for (const p of [
      "/studio/calendar",
      "/customer",
      "/studio/consultations",
      "/customer/consultations",
      "/studio/notifications",
      "/notifications",
    ])
      revalidatePath(p);
    return { id: String(saved.consultation_id) };
  } catch (e) {
    if (["23P01", "23505", "22012"].includes((e as { code: string }).code))
      return conflict;
    throw e;
  }
}
