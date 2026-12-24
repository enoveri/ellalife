import Link from "next/link";
import {Flame, CheckCircle2, ChevronRight, Eye} from "lucide-react";
import {SafeForm} from "@/components/safe-form";
import {checkIn} from "@/app/customer/actions";
import {MOODS, ENERGY, mood as moodOf, energyLabel, recentCheckins, streak, todayEAT, addDays, type Checkin} from "@/lib/checkins";

const chip = "flex min-h-12 cursor-pointer items-center justify-center gap-1 rounded-2xl border border-[rgba(69,44,41,.12)] bg-white px-2 text-sm font-medium shadow-[var(--shadow-sm)] transition duration-200 active:scale-95 has-[:checked]:border-[#9D4455] has-[:checked]:bg-[#9D4455] has-[:checked]:text-white has-[:checked]:shadow-[var(--shadow-rose)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#9D4455]";

export function CheckinForm({today, goals}: {today?: Checkin; goals: {id: string; title: string}[]}) {
  return (
    <SafeForm action={checkIn} success="Checked in" className="space-y-3">
      <fieldset className="space-y-1">
        <legend className="text-sm font-semibold">How are you feeling?</legend>
        <div className="grid grid-cols-5 gap-1.5">
          {MOODS.map(m => (
            <label key={m.v} className={chip + " flex-col gap-1 !px-0.5 py-1.5 text-[10.5px] tracking-tight"}>
              <input type="radio" name="mood" value={m.v} required defaultChecked={today?.mood === m.v} className="sr-only" />
              <span aria-hidden="true" className="text-[22px] leading-none">{m.emoji}</span>{m.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-1">
        <legend className="text-sm font-semibold">Energy <span className="font-normal text-[#785c58]">(optional)</span></legend>
        <div className="grid grid-cols-5 gap-1.5">
          {ENERGY.map((e, i) => (
            <label key={e} className={chip} title={e}>
              <input type="radio" name="energy" value={i + 1} defaultChecked={today?.energy === i + 1} className="sr-only" />
              {i + 1}<span className="sr-only"> – {e}</span>
            </label>
          ))}
        </div>
        <p className="flex justify-between text-xs text-[#785c58]"><span>Drained</span><span>Full of energy</span></p>
      </fieldset>
      {goals.length > 0 && (
        <label className="block space-y-1 text-sm">
          <span className="font-semibold">Today I'm focusing on <span className="font-normal text-[#785c58]">(optional)</span></span>
          <select name="focus" className="dash-input" defaultValue={today?.focus_plan_id || ""}>
            <option value="">No particular goal</option>
            {goals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </label>
      )}
      <label className="block space-y-1 text-sm">
        <span className="font-semibold">One thought, win or worry <span className="font-normal text-[#785c58]">(optional)</span></span>
        <textarea name="note" maxLength={1000} rows={2} className="dash-input" defaultValue={today?.note || ""} />
      </label>
      <button className="dash-button flex w-full items-center justify-center gap-2"><CheckCircle2 size={18} />{today ? "Update check-in" : "Check in"}</button>
    </SafeForm>
  );
}

/** Daily check-in on the member dashboard: today's form or summary, streak, and the past week. */
export async function CheckinPanel({userId, intention, goals}: {userId: string; intention?: string; goals: {id: string; title: string}[]}) {
  const [recent, s] = await Promise.all([recentCheckins(userId, 7), streak(userId)]);
  const day = todayEAT();
  const today = recent.find(c => c.day === day);
  const week = Array.from({length: 7}, (_, i) => addDays(day, i - 6)).map(d => ({d, c: recent.find(c => c.day === d)}));
  const m = moodOf(today?.mood);
  return (
    <div className="dash-panel">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-[22px]">Daily check-in</h2>
        {s.streak > 0 && <span className="ui-badge gap-1"><Flame size={13} />{s.streak}-day streak</span>}
      </div>
      {intention && <p className="rounded-2xl bg-[#FBEAE6] px-4 py-3 font-display text-[17px] italic leading-snug break-words text-[#833646]">“{intention}”</p>}

      {today && m ? (
        <div className="space-y-2">
          <p className="text-sm"><span aria-hidden="true" className="text-xl">{m.emoji}</span> Today you're feeling <strong>{m.label.toLowerCase()}</strong>{today.energy ? <>, energy <strong>{energyLabel(today.energy)?.toLowerCase()}</strong></> : null}.</p>
          {today.focus && <p className="text-sm">Focus: <strong>{today.focus}</strong></p>}
          {today.note && <p className="whitespace-pre-wrap break-words rounded-xl bg-[#FFF2EC] p-3 text-sm">{today.note}</p>}
          {today.mood! <= 2 && (
            <p className="rounded-xl border border-[#E8BAB9] p-3 text-sm">Thank you for being honest. Hard days are part of growth. If you'd like support, <Link className="font-semibold text-[#9D4455] underline" href="/customer/consultations">reach out to Ella</Link>.</p>
          )}
          <details className="dash-add">
            <summary>Edit today's check-in</summary>
            <div className="mt-2"><CheckinForm today={today} goals={goals} /></div>
          </details>
        </div>
      ) : (
        <>
          <p className="text-sm text-[#785c58]">One small step today is enough to begin.</p>
          <CheckinForm today={today} goals={goals} />
        </>
      )}

      <ol className="grid grid-cols-7 gap-1 text-center" aria-label="Your last 7 days">
        {week.map(({d, c}) => {
          const wm = moodOf(c?.mood);
          const name = new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", {timeZone: "UTC", weekday: "short"});
          return (
            <li key={d} className={"rounded-xl py-1.5 text-xs " + (c ? "bg-[#FBEAE6]" : "") + (d === day ? " ring-1 ring-[#9D4455]/40" : "")}>
              <span className="block text-[#785c58]">{name.slice(0, 2)}</span>
              <span aria-hidden="true" className="block text-base leading-6">{c ? wm?.emoji || "✓" : "·"}</span>
              <span className="sr-only">{c ? (wm ? wm.label : "checked in") : "no check-in"}</span>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#785c58]">
        <span>{s.total} days checked in</span>
        <Link href="/customer/checkins" className="flex items-center gap-1 font-semibold text-[#9D4455]">See your trends <ChevronRight size={14} /></Link>
      </div>
      <p className="flex items-center gap-1 text-xs text-[#785c58]"><Eye size={14} /> Ella can see your check-ins, to support you.</p>
    </div>
  );
}
