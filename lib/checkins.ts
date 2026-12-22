import "server-only";
import {db} from "@/lib/programs";

export const MOODS = [
  {v: 1, label: "Struggling", emoji: "😞"},
  {v: 2, label: "Low", emoji: "😕"},
  {v: 3, label: "Okay", emoji: "😐"},
  {v: 4, label: "Good", emoji: "🙂"},
  {v: 5, label: "Great", emoji: "😄"},
] as const;
export const ENERGY = ["Drained", "Tired", "Steady", "Energised", "Full of energy"] as const;

export const mood = (v: unknown) => MOODS.find(m => m.v === Number(v));
export const energyLabel = (v: unknown) => (Number(v) >= 1 && Number(v) <= 5 ? ENERGY[Number(v) - 1] : null);

export type Checkin = {day: string; mood: number | null; energy: number | null; note: string; focus: string | null; focus_plan_id: string | null};

/** Today's date in East Africa Time, as YYYY-MM-DD. */
export const todayEAT = () => new Date(Date.now() + 3 * 3600_000).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => new Date(Date.parse(day + "T00:00:00Z") + n * 86400_000).toISOString().slice(0, 10);
export const shortDay = (day: string) => new Date(day + "T00:00:00Z").toLocaleDateString("en-GB", {timeZone: "UTC", weekday: "short", day: "numeric", month: "short"});

/** Check-ins for the last `days` days (oldest first), with the focus goal's title. */
export async function recentCheckins(user: string, days: number, sharedOnly = false): Promise<Checkin[]> {
  const rows = await db()`select c.day::text as day, c.mood, c.energy, c.note, c.focus_plan_id, g.title as focus
    from ella.daily_checkins c left join ella.plans g on g.id = c.focus_plan_id and (not ${sharedOnly} or g.share_progress)
    where c.user_id = ${user}::uuid and c.day > (now() at time zone 'Africa/Kampala')::date - ${days}::int
    order by c.day`;
  return rows as Checkin[];
}

/** Consecutive days checked in, counting back from today (or yesterday, if today isn't done yet). */
export async function streak(user: string) {
  const rows = await db()`select day::text as day from ella.daily_checkins where user_id = ${user}::uuid
    and day > (now() at time zone 'Africa/Kampala')::date - 400 order by day desc`;
  const have = new Set(rows.map(r => String(r.day)));
  let day = todayEAT();
  if (!have.has(day)) day = addDays(day, -1);
  let n = 0;
  while (have.has(day)) { n++; day = addDays(day, -1); }
  const total = (await db()`select count(*)::int as n from ella.daily_checkins where user_id = ${user}::uuid`)[0]?.n ?? 0;
  return {streak: n, total: Number(total)};
}

