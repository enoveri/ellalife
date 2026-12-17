import "server-only";
import {db} from "@/lib/programs";

export const SITE = "https://ellalife.org";

export type CalStatus = "CONFIRMED" | "TENTATIVE" | "CANCELLED";
export type CalEvent = {
  uid: string;
  title: string;
  start: Date;
  end: Date;
  location?: string | null;
  url?: string | null;
  path?: string;
  note?: string;
  status?: CalStatus;
};

type Row = Record<string, unknown>;
const text = (x: unknown) => (x == null ? "" : String(x));
export const httpsOnly = (x: unknown) => {
  const s = text(x);
  return /^https:\/\//i.test(s) ? s : null;
};

// --- Building events from database rows -------------------------------------

export function sessionEvent(row: Row, admin: boolean): CalEvent {
  const program = text(row.program_title);
  return {
    uid: `session-${row.id}@ellalife.org`,
    title: program ? `${text(row.title)} · ${program}` : text(row.title),
    start: new Date(text(row.starts_at)),
    end: new Date(text(row.ends_at)),
    location: text(row.venue),
    url: httpsOnly(row.meeting_url),
    path: (admin ? "/studio/programs/" : "/programs/") + text(row.program_id),
    note: program ? `Ella program session for ${program}.` : "Ella program session.",
    status: row.cancelled_at ? "CANCELLED" : "CONFIRMED",
  };
}

const appointmentStatus = (s: unknown): CalStatus =>
  s === "Cancelled" ? "CANCELLED" : s === "Confirmed" || s === "Completed" ? "CONFIRMED" : "TENTATIVE";

export function appointmentEvent(row: Row, admin: boolean): CalEvent {
  const goal = text(row.goal_title);
  const status = appointmentStatus(row.status);
  return {
    uid: `appointment-${row.id}@ellalife.org`,
    title: admin
      ? `Consultation · ${text(row.display_name) || "Member"}${goal ? ": " + goal : ""}`
      : `Ella consultation${goal ? ": " + goal : ""}`,
    start: new Date(text(row.starts_at)),
    end: new Date(text(row.ends_at)),
    location: text(row.venue),
    // Members only get the link once the time is agreed, as on the page.
    url: admin || row.status === "Confirmed" ? httpsOnly(row.meeting_url) : null,
    path: (admin ? "/studio/consultations/" : "/customer/consultations/") + text(row.consultation_id),
    note:
      status === "TENTATIVE"
        ? "Proposed time, not yet confirmed. Open Ella to confirm or ask for another time."
        : "Goal consultation with Ella.",
    status,
  };
}

// --- Loading events a person is allowed to see -----------------------------

export async function loadSession(id: string, userId: string, admin: boolean) {
  const r = await db()`select s.*,p.title as program_title from ella.program_sessions s join ella.programs p on p.id=s.program_id
    where s.id=${id}::uuid and (${admin} or (p.published and exists(select 1 from ella.program_enrollments e where e.program_id=s.program_id and e.user_id=${userId}::uuid)))`;
  return r[0] ? sessionEvent(r[0], admin) : null;
}

export async function loadAppointment(id: string, userId: string, admin: boolean) {
  const r = await db()`select a.*,c.goal_title,p.display_name from ella.consultation_appointments a join ella.goal_consultations c on c.id=a.consultation_id
    left join ella.profiles p on p.user_id=c.user_id where a.id=${id}::uuid and (${admin} or c.user_id=${userId}::uuid)`;
  return r[0] ? appointmentEvent(r[0], admin) : null;
}

/** Everything for a person's subscription feed: 60 days back, a year ahead. */
export async function feedEvents(userId: string, admin: boolean) {
  const s = db();
  const [sessions, appointments] = await Promise.all([
    admin
      ? s`select s.*,p.title as program_title from ella.program_sessions s join ella.programs p on p.id=s.program_id
          where s.starts_at>now()-interval '60 days' and s.starts_at<now()+interval '365 days' order by s.starts_at limit 2000`
      : s`select s.*,p.title as program_title from ella.program_sessions s join ella.programs p on p.id=s.program_id
          join ella.program_enrollments e on e.program_id=s.program_id and e.user_id=${userId}::uuid
          where p.published and s.starts_at>now()-interval '60 days' and s.starts_at<now()+interval '365 days' order by s.starts_at limit 2000`,
    s`select a.*,c.goal_title,p.display_name from ella.consultation_appointments a join ella.goal_consultations c on c.id=a.consultation_id
      left join ella.profiles p on p.user_id=c.user_id
      where (case when ${admin} then c.assigned_to=${userId}::uuid else c.user_id=${userId}::uuid end)
      and a.starts_at>now()-interval '60 days' and a.starts_at<now()+interval '365 days' order by a.starts_at limit 1000`,
  ]);
  return [...sessions.map(r => sessionEvent(r, admin)), ...appointments.map(r => appointmentEvent(r, admin))];
}

// --- iCalendar (RFC 5545) -----------------------------------------------------

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Lines may be at most 75 octets; continuation lines start with a space. */
function fold(line: string) {
  const out: string[] = [];
  let cur = "", bytes = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (bytes + n > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
      bytes = 0;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

function details(e: CalEvent) {
  return [e.note, e.url ? "Join online: " + e.url : "", e.path ? "Open in Ella: " + SITE + e.path : ""].filter(Boolean).join("\n");
}

export function ics(events: CalEvent[], opts: {name?: string; alarm?: boolean} = {}) {
  const now = stamp(new Date());
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ella//ellalife.org//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  if (opts.name) lines.push("X-WR-CALNAME:" + esc(opts.name), "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H");
  for (const e of events) {
    if (!Number.isFinite(e.start.valueOf()) || !Number.isFinite(e.end.valueOf())) continue;
    lines.push("BEGIN:VEVENT", "UID:" + e.uid, "DTSTAMP:" + now, "DTSTART:" + stamp(e.start), "DTEND:" + stamp(e.end), "SUMMARY:" + esc(e.title));
    if (e.location) lines.push("LOCATION:" + esc(e.location));
    if (e.url) lines.push("URL:" + e.url);
    else if (e.path) lines.push("URL:" + SITE + e.path);
    const d = details(e);
    if (d) lines.push("DESCRIPTION:" + esc(d));
    lines.push("STATUS:" + (e.status || "CONFIRMED"));
    if (opts.alarm && e.status !== "CANCELLED")
      lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(e.title), "TRIGGER:-PT30M", "END:VALARM");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Prefilled "create event" page in Google Calendar. */
export function googleLink(e: CalEvent) {
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: stamp(e.start) + "/" + stamp(e.end),
    details: details(e),
    location: e.url || e.location || "",
  });
  return "https://calendar.google.com/calendar/render?" + q.toString();
}

export const feedPath = (token: string) => `/api/calendar/feed/${token}.ics`;
