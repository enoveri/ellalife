"use server";
import { syncGoogle } from "@/lib/google-calendar";
import { db, uuid, field } from "@/lib/programs";
import { requireAdmin } from "@/lib/auth/admin";
import { safeLink, safeDay } from "@/lib/consultations";
import { revalidatePath } from "next/cache";
export async function changeSlots(f: FormData) {
  const u = await requireAdmin(),
    sql = db();
  if (f.has("remove")) {
    const result =
      await sql`delete from ella.coaching_slots where id=${uuid(f.get("remove"))}::uuid returning id`;
    revalidatePath("/studio/calendar");
    return result.length
      ? "Time removed."
      : "This slot has changed. Refresh the calendar.";
  }
  let day, url;
  try {
    day = safeDay(field(f, "day", 10));
    url = safeLink(field(f, "url", 1500));
  } catch {
    return "Check the date and use an HTTPS meeting link.";
  }
  const venue = field(f, "venue", 250),
    time = field(f, "time", 5),
    minutes = Number(f.get("minutes")),
    count = Number(f.get("count"));
  if (
    !day ||
    !venue ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
    ![15, 30, 45, 60, 90, 120].includes(minutes) ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 12
  )
    return "Check the date, start time, duration and location.";
  const start = new Date(day + "T" + time + ":00+03:00"),
    end = new Date(start.valueOf() + count * minutes * 60000);
  if (
    start.valueOf() <= Date.now() ||
    end.valueOf() > new Date(day + "T00:00:00+03:00").valueOf() + 86400000
  )
    return "Choose a future time and finish by midnight.";
  try {
    if (!(await syncGoogle()))
      return "Calendar sync failed. Refresh Google Calendar first.";
    const [check] =
      await sql`select ella.google_clear(${start.toISOString()}::timestamptz,${end.toISOString()}::timestamptz) as ok`;
    if (!check.ok)
      return "Google Calendar blocks this time. Choose another time within 365 days or allow bookings on that occurrence.";
    if (f.has("edit")) {
      if (count !== 1) return "Edit one time at a time.";
      // Rotate the slot key so an older booking form cannot reserve the changed time.
      const [saved] = await sql`update ella.coaching_slots
        set id=gen_random_uuid(),starts_at=${start.toISOString()}::timestamptz,ends_at=${end.toISOString()}::timestamptz,
          venue=${venue},meeting_url=${url}
        where id=${uuid(f.get("edit"))}::uuid and starts_at>now()
        and not exists(select 1 from ella.consultation_appointments where status in ('Confirmed','Proposed','Reschedule requested') and starts_at<${end.toISOString()} and ends_at>${start.toISOString()})
        and not exists(select 1 from ella.program_sessions where cancelled_at is null and starts_at<${end.toISOString()} and ends_at>${start.toISOString()})
        returning id`;
      revalidatePath("/studio/calendar");
      return saved
        ? "Time updated."
        : "This time has changed or overlaps a reservation. Check the calendar.";
    }
    const result =
      await sql`insert into ella.coaching_slots(owner_id,starts_at,ends_at,venue,meeting_url)
 select ${u.id}::uuid,t,t+make_interval(mins=>${minutes}::int),${venue},${url}
 from generate_series(${start.toISOString()}::timestamptz,${end.toISOString()}::timestamptz-interval '1 second',make_interval(mins=>${minutes}::int)) t
 where not exists(select 1 from ella.consultation_appointments where status in ('Confirmed','Proposed','Reschedule requested') and starts_at<${end.toISOString()} and ends_at>${start.toISOString()})
 and not exists(select 1 from ella.program_sessions where cancelled_at is null and starts_at<${end.toISOString()} and ends_at>${start.toISOString()}) returning id`;
    revalidatePath("/studio/calendar");
    return result.length
      ? "Availability published."
      : "That range overlaps an appointment or programme session.";
  } catch (e) {
    if ((e as { code?: string }).code === "23P01")
      return "That range overlaps existing availability.";
    throw e;
  }
}
