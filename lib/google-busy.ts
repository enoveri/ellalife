import ICAL from "ical.js";
import { createHash } from "node:crypto";
export type Busy = { key: string; start: string; end: string };
type Time = InstanceType<typeof ICAL.Time>;
type Entry = InstanceType<typeof ICAL.Component>;

// Convert floating dates (particularly all-day events) in the calendar's own zone.
function instant(t: Time, zone: string) {
  if (!t.isDate && t.zone.tzid !== "floating") return t.toUnixTime() * 1000;
  const fmt = new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const raw = Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute, t.second);
  let ms = raw;
  for (let i = 0; i < 3; i++) {
    const offset = Date.parse(fmt.format(ms).replace(" ", "T") + "Z") - ms;
    if (ms === raw - offset) break;
    ms = raw - offset;
  }
  return ms;
}
export function busyPeriods(source: string, now = Date.now()) {
  if (!source.trim().endsWith("END:VCALENDAR")) throw Error("Invalid calendar");
  const cal = new ICAL.Component(ICAL.parse(source.trim()));
  if (cal.name !== "vcalendar") throw Error("Invalid calendar");
  const defaultZone = String(
    cal.getFirstPropertyValue("x-wr-timezone") || "Africa/Kampala",
  );
  const bounds = now + 366 * 86400000,
    periods = new Map<string, Busy>();
  const all = cal.getAllSubcomponents("vevent");
  const exclusions = new Set<string>();
  const uid = (c: Entry) => String(c.getFirstPropertyValue("uid") || "");
  const tz = (c: Entry) =>
    String(c.getFirstProperty("dtstart")?.getParameter("tzid") || defaultZone);
  const identity = (c: Entry, r: Time) =>
    uid(c) +
    "|" +
    instant(
      r,
      String(
        c.getFirstProperty("recurrence-id")?.getParameter("tzid") || tz(c),
      ),
    );
  for (const c of all)
    if (c.hasProperty("recurrence-id"))
      exclusions.add(
        identity(c, c.getFirstPropertyValue("recurrence-id") as Time),
      );
  let steps = 0;
  for (const c of all) {
    if (
      String(c.getFirstPropertyValue("status")).toUpperCase() === "CANCELLED" ||
      String(c.getFirstPropertyValue("transp")).toUpperCase() === "TRANSPARENT"
    )
      continue;
    const ev = new ICAL.Event(c, { exceptions: [] });
    const zone = tz(c);
    const add = (a: Time, b: Time) => {
      const start = instant(a, zone),
        end = instant(b, zone);
      if (!Number.isFinite(start) || !Number.isFinite(end))
        throw Error("Invalid date");
      if (end <= now || start >= bounds || end <= start) return;
      const key = createHash("sha256")
        .update(uid(c) + "|" + start + "|" + end)
        .digest("hex");
      periods.set(key, {
        key,
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString(),
      });
      if (periods.size > 8000) throw Error("Too many dates");
    };
    if (!ev.isRecurring() || ev.isRecurrenceException()) {
      add(ev.startDate, ev.endDate);
      continue;
    }
    const iterator = ev.iterator();
    for (let next = iterator.next(); next; next = iterator.next()) {
      if (++steps > 75000) throw Error("Calendar too large");
      if (instant(next, zone) >= bounds) break;
      if (exclusions.has(identity(c, next))) continue;
      const item = ev.getOccurrenceDetails(next);
      add(item.startDate, item.endDate);
    }
  }
  return [...periods.values()].sort((a, b) => a.start.localeCompare(b.start));
}
