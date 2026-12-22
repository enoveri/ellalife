import Link from "next/link";
import {requireAdmin} from "@/lib/auth/admin";
import {db} from "@/lib/programs";
import {cbox} from "@/lib/consultations";
import {mood as moodOf, shortDay, todayEAT, addDays} from "@/lib/checkins";
import {Search, HeartCrack, Moon, ChevronRight, UsersRound} from "lucide-react";

export const dynamic = "force-dynamic";

type Row = {
  user_id: string; display_name: string; city: string | null; last_day: string | null; last_mood: number | null;
  low_recent: boolean; avg7: string | null; goals: number; programs: number; open_consults: number;
};

export default async function Clients({searchParams}: {searchParams: Promise<{q?: string}>}) {
  await requireAdmin();
  const q = String((await searchParams).q || "").trim().slice(0, 100);
  const like = "%" + q.replace(/[\\%_]/g, m => "\\" + m) + "%";
  const rows = (await db()`select p.user_id, p.display_name, p.city,
      (select max(day)::text from ella.daily_checkins c where c.user_id = p.user_id) as last_day,
      (select mood from ella.daily_checkins c where c.user_id = p.user_id and mood is not null order by day desc limit 1) as last_mood,
      exists (select 1 from (select mood from ella.daily_checkins c where c.user_id = p.user_id and mood is not null
        and day > (now() at time zone 'Africa/Kampala')::date - 14 order by day desc limit 3) x where x.mood <= 2) as low_recent,
      (select round(avg(mood), 1)::text from ella.daily_checkins c where c.user_id = p.user_id and mood is not null
        and day > (now() at time zone 'Africa/Kampala')::date - 7) as avg7,
      (select count(*)::int from ella.plans g where g.share_progress and g.user_id = p.user_id and g.completed_at is null) as goals,
      (select count(*)::int from ella.program_enrollments e where e.user_id = p.user_id) as programs,
      (select count(*)::int from ella.goal_consultations g where g.user_id = p.user_id and g.status <> 'Closed') as open_consults
    from ella.profiles p
    where p.onboarding_completed_at is not null and not ella.is_admin(p.user_id)
      and (${q} = '' or p.display_name ilike ${like} or coalesce(p.phone, '') ilike ${like} or coalesce(p.city, '') ilike ${like})
    order by p.display_name limit 500`) as Row[];

  const quietSince = addDays(todayEAT(), -7);
  const flag = (r: Row) => (r.low_recent ? 0 : !r.last_day || r.last_day <= quietSince ? 1 : 2);
  // Needs attention first: low mood recently, then quiet for a week; within a group, most recently active first.
  rows.sort((a, b) => flag(a) - flag(b) || String(b.last_day || "").localeCompare(String(a.last_day || "")));
  const attention = rows.filter(r => flag(r) < 2).length;

  return (
    <section className="mx-auto max-w-5xl space-y-5 p-5 py-8">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[#9D4455]">Ella Studio</p>
        <h1 className="font-display text-4xl">Clients</h1>
        <p className="text-sm text-[#785c58]">Everyone who has joined Ella. Clients who may need attention are listed first{attention ? ` (${attention} now)` : ""}.</p>
      </header>
      <form className="flex items-center gap-2 rounded-xl border border-[#E8BAB9] bg-white/80 px-3 py-2" action="/studio/clients">
        <Search size={18} />
        <input name="q" defaultValue={q} placeholder="Search name, phone or town" className="min-w-0 flex-1 bg-transparent px-2 py-2 outline-none" />
        <button className="rounded-lg bg-[#9D4455] px-4 py-2 text-sm text-white">Search</button>
      </form>
      {!rows.length ? (
        <div className={cbox}><UsersRound size={26} /><p>{q ? "No clients match that search." : "No clients yet."}</p></div>
      ) : (
        <div className="divide-y divide-[#E8BAB9] rounded-2xl border border-[#E8BAB9] bg-white/70">
          {rows.map(r => {
            const m = moodOf(r.last_mood);
            const f = flag(r);
            return (
              <Link key={r.user_id} href={"/studio/clients/" + r.user_id} className="flex items-center gap-3 p-4 hover:bg-[#FFF2EC]">
                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-[#F6DAD5] font-semibold">{(r.display_name || "E").slice(0, 1).toUpperCase()}</div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <strong className="truncate">{r.display_name || "Ella member"}</strong>
                    {f === 0 && <span className="inline-flex items-center gap-1 rounded-full bg-[#9D4455] px-2 py-0.5 text-xs text-white"><HeartCrack size={13} /> Low mood recently</span>}
                    {f === 1 && <span className="inline-flex items-center gap-1 rounded-full bg-[#F6DAD5] px-2 py-0.5 text-xs"><Moon size={13} /> {r.last_day ? "Quiet for a week+" : "Never checked in"}</span>}
                  </p>
                  <p className="text-xs text-[#785c58]">
                    {r.last_day ? "Last check-in " + shortDay(r.last_day) : "No check-ins"}{m ? " · " + m.emoji + " " + m.label : ""}{r.avg7 ? " · 7-day mood " + r.avg7 + "/5" : ""}
                    {" · "}{r.goals} active goal{r.goals === 1 ? "" : "s"} · {r.programs} program{r.programs === 1 ? "" : "s"}{r.open_consults ? " · " + r.open_consults + " open consultation" + (r.open_consults === 1 ? "" : "s") : ""}{r.city ? " · " + r.city : ""}
                  </p>
                </div>
                <ChevronRight size={18} className="shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

