import Link from "next/link";
import {db, member, date} from "@/lib/programs";
import {cbox, primary, secondary} from "@/lib/consultations";
import {todaysPrompt, entryLabel, type Entry} from "@/lib/journal";
import {ArrowLeft, LockKeyhole, Share2, Search, PenLine, Sparkles} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Journal({searchParams}: {searchParams: Promise<{q?: string}>}) {
  const u = await member();
  const q = String((await searchParams).q || "").trim().slice(0, 100);
  const like = "%" + q.replace(/[\\%_]/g, m => "\\" + m) + "%";
  const [entries, count] = await Promise.all([
    db()`select j.*, g.title as goal from ella.journal_entries j left join ella.plans g on g.id = j.plan_id
      where j.user_id = ${u.id}::uuid and (${q} = '' or j.title ilike ${like} or j.body ilike ${like} or j.prompt ilike ${like})
      order by j.created_at desc limit 100`,
    db()`select count(*)::int as n from ella.journal_entries where user_id = ${u.id}::uuid`,
  ]);
  const total = Number(count[0]?.n || 0);
  const today = todaysPrompt();
  return (
    <section className="mx-auto max-w-3xl space-y-5 p-5 py-8">
      <Link href="/customer" className="flex items-center gap-2 text-sm underline"><ArrowLeft size={16} /> My Ella</Link>
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[#9D4455]">Reflection journal</p>
        <h1 className="font-display text-4xl">My journal</h1>
        <p className="flex items-center gap-1 text-sm text-[#785c58]"><LockKeyhole size={14} /> Private to you. Ella only sees entries you choose to share.</p>
      </header>

      <div className={cbox}>
        <p className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#9D4455]"><Sparkles size={15} /> Today's prompt</p>
        <p className="font-display text-2xl leading-snug">{today.text}</p>
        <div className="flex flex-wrap gap-2">
          <Link href={"/customer/journal/new?prompt=" + today.index} className={primary}><PenLine size={17} /> Write about this</Link>
          <Link href="/customer/journal/new" className={secondary}>Write freely</Link>
        </div>
      </div>

      {total > 0 && (
        <form action="/customer/journal" className="flex items-center gap-2 rounded-xl border border-[#E8BAB9] bg-white/80 px-3 py-2">
          <Search size={18} />
          <input name="q" defaultValue={q} placeholder="Search your entries" className="min-w-0 flex-1 bg-transparent px-2 py-2 outline-none" />
          <button className="rounded-lg bg-[#9D4455] px-4 py-2 text-sm text-white">Search</button>
        </form>
      )}

      <div className="space-y-3">
        {total === 0 && <p className="text-sm text-[#785c58]">Your entries will appear here. There's no right way to journal: a few honest lines are enough.</p>}
        {total > 0 && !entries.length && <p className="text-sm text-[#785c58]">No entries match "{q}". <Link className="underline" href="/customer/journal">Show all</Link></p>}
        {(entries as Entry[]).map(e => (
          <Link key={e.id} href={"/customer/journal/" + e.id} className="block rounded-2xl border border-[#E8BAB9] bg-white/75 p-4 hover:bg-[#FFF2EC]">
            <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#785c58]">
              <span>{date(e.created_at).replace(/,.*$/, "")}</span>
              {e.shared_at && <span className="inline-flex items-center gap-1 rounded-full bg-[#F6DAD5] px-2 py-0.5 text-[#452C29]"><Share2 size={12} /> Shared with Ella</span>}
            </p>
            <p className="mt-1 font-semibold break-words">{entryLabel(e)}</p>
            {e.prompt && <p className="text-xs italic text-[#785c58]">{e.prompt}</p>}
            {e.goal && <p className="text-xs text-[#785c58]">Goal: {e.goal}</p>}
          </Link>
        ))}
      </div>
    </section>
  );
}
