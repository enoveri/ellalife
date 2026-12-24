import "server-only";
import {db} from "@/lib/programs";
import {httpsOnly} from "@/lib/calendar";

/** The facts shown in a consultation email: who it is with, what it is about, and when. */
export type About = {person: string; topic: string; admin: boolean; rows: [string, string][]; join: string | null};

const part = (x: Date, o: Intl.DateTimeFormatOptions) => x.toLocaleString("en-GB", {timeZone: "Africa/Kampala", ...o});

/** "Wed 23 Dec 2026, 09:30 to 10:00 EAT" */
export function meetingTime(start: unknown, end: unknown) {
  const a = new Date(String(start)), b = new Date(String(end)), clock = {hour: "2-digit", minute: "2-digit"} as const;
  return `${part(a, {weekday: "short"})} ${part(a, {day: "numeric", month: "short", year: "numeric"})}, ${part(a, clock)} to ${part(b, clock)} EAT`;
}

function meetingStatus(status: string, past: boolean, admin: boolean) {
  if (status === "Proposed") return past ? "Passed without an answer" : admin ? "Waiting for the member to confirm" : "Waiting for you to confirm";
  if (status === "Reschedule requested") return admin ? "The member asked for another time" : "You asked for another time";
  if (status === "Confirmed" && past) return "Confirmed, not yet marked completed";
  return status;
}

/**
 * Details for the notices that are about a consultation, by notice ID.
 * The member's private answers are left out on purpose: they stay inside the app.
 */
export async function aboutConsultations(ids: string[]) {
  const rows = await db()`select n.id, n.action_path like '/studio/%' as admin, c.goal_title, c.category, c.preferred_format, c.status as case_status,
      p.display_name, coach.display_name as coach, a.starts_at, a.ends_at, a.venue, a.meeting_url, a.status
    from ella.community_notifications n
    join ella.goal_consultations c on c.id = substring(n.action_path from '^/(?:studio|customer)/consultations/([0-9a-f-]{36})$')::uuid
      and (n.action_path like '/studio/%' or c.user_id = n.user_id)
    left join ella.profiles p on p.user_id = c.user_id
    left join ella.profiles coach on coach.user_id = c.assigned_to
    left join lateral (select * from ella.consultation_appointments x where x.consultation_id = c.id
      and case when n.appointment_id is null then x.status in ('Proposed', 'Confirmed') and x.starts_at > now() else x.id = n.appointment_id end
      order by x.starts_at limit 1) a on true
    where n.id = any(${ids}::uuid[])`;
  return new Map(rows.map(r => {
    const admin = Boolean(r.admin), person = admin ? r.display_name || "Ella member" : r.coach || "Ella’s coaching team";
    const past = r.ends_at && new Date(r.ends_at).getTime() < Date.now();
    const facts: [string, string][] = [[admin ? "Member" : "With", person], ["About", r.goal_title], ["Area", r.category]];
    if (r.starts_at) facts.push(["When", meetingTime(r.starts_at, r.ends_at)], ["Where", r.venue], ["Meeting", meetingStatus(r.status, past, admin)]);
    else facts.push(["Format", r.preferred_format], ["Status", r.case_status]);
    return [String(r.id), {person, topic: r.goal_title, admin, rows: facts, join: r.status === "Confirmed" && !past ? httpsOnly(r.meeting_url) : null} as About];
  }));
}
