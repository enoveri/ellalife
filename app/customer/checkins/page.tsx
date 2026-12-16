import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {member} from "@/lib/programs";
import {recentCheckins, streak, todayEAT, shortDay, mood as moodOf, energyLabel} from "@/lib/checkins";
import {CheckinChart} from "@/components/checkin-chart";
import {cbox} from "@/lib/consultations";

export const dynamic = "force-dynamic";

export default async function Checkins() {
  const u = await member();
  const [rows, s] = await Promise.all([recentCheckins(u.id, 90), streak(u.id)]);
  const last30 = rows.filter(r => r.day > new Date(Date.now() + 3 * 3600_000 - 30 * 86400_000).toISOString().slice(0, 10));
  return (
    <section className="mx-auto max-w-3xl space-y-5 p-5 py-8">
      <Link href="/customer" className="flex items-center gap-2 text-sm underline"><ArrowLeft size={16} /> My Ella</Link>
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[#9D4455]">Daily check-ins</p>
        <h1 className="font-display text-4xl">Your trends</h1>
        <p className="text-sm text-[#785c58]">{s.streak > 0 ? `${s.streak}-day streak · ` : ""}{s.total} days checked in. Ella can see your check-ins, to support you.</p>
      </header>
      <div className={cbox}>
        <h2 className="font-display text-2xl">Last 30 days</h2>
        <CheckinChart checkins={last30} end={todayEAT()} />
      </div>
      <div className={cbox}>
        <h2 className="font-display text-2xl">Recent check-ins</h2>
        {!rows.length && <p className="text-sm text-[#785c58]">No check-ins yet. Check in from <Link className="underline" href="/customer">your Ella space</Link>.</p>}
        {[...rows].reverse().map(c => {
          const m = moodOf(c.mood);
          return (
            <article key={c.day} className="space-y-1 border-t border-[#E8BAB9] pt-3 text-sm">
              <p className="flex flex-wrap justify-between gap-2">
                <strong>{shortDay(c.day)}</strong>
                <span>{m ? <><span aria-hidden="true">{m.emoji}</span> {m.label}</> : "Checked in"}{c.energy ? " · Energy " + c.energy + "/5 (" + energyLabel(c.energy)?.toLowerCase() + ")" : ""}</span>
              </p>
              {c.focus && <p className="text-[#785c58]">Focus: {c.focus}</p>}
              {c.note && <p className="whitespace-pre-wrap break-words">{c.note}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
