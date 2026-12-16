import Link from "next/link";
import {notFound} from "next/navigation";
import {db, member, uuid, date} from "@/lib/programs";
import {JournalEditor} from "@/components/journal-editor";
import {deleteEntry} from "../actions";
import {ArrowLeft} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function EditEntry({params, searchParams}: {params: Promise<{id: string}>; searchParams: Promise<{saved?: string}>}) {
  const u = await member();
  let id: string;
  try { id = uuid((await params).id); } catch { notFound(); }
  const s = db();
  const e = (await s`select * from ella.journal_entries where id = ${id}::uuid and user_id = ${u.id}::uuid`)[0];
  if (!e) notFound();
  const goals = await s`select id, title from ella.plans where user_id = ${u.id}::uuid and (completed_at is null or id = ${e.plan_id}::uuid) order by target_date nulls last, id`;
  const saved = (await searchParams).saved === "1";
  return (
    <section className="mx-auto max-w-3xl space-y-5 p-5 py-8">
      <Link href="/customer/journal" className="flex items-center gap-2 text-sm underline"><ArrowLeft size={16} /> My journal</Link>
      <header className="space-y-1">
        <p className="text-xs text-[#785c58]">Written {date(e.created_at)}{e.updated_at && String(e.updated_at) !== String(e.created_at) ? " · edited " + date(e.updated_at) : ""}</p>
        <h1 className="font-display text-4xl">Journal entry</h1>
      </header>
      {saved && <p role="status" className="rounded-xl bg-[#F6DAD5] p-3 text-sm">Saved.{e.shared_at ? " This entry is shared with Ella." : " This entry is private."}</p>}
      <JournalEditor entry={{id, title: e.title, body: e.body, plan_id: e.plan_id, shared_at: e.shared_at}} prompt={e.prompt || undefined}
        goals={goals.map(g => ({id: String(g.id), title: String(g.title)}))} />
      <details className="text-right text-sm">
        <summary className="cursor-pointer text-[#9D4455] underline">Delete this entry</summary>
        <form action={deleteEntry} className="mt-2 flex flex-wrap items-center justify-end gap-2">
          <input type="hidden" name="id" value={id} />
          <span>This can't be undone.</span>
          <button className="rounded-xl bg-[#9D4455] px-4 py-2 font-semibold text-white">Delete permanently</button>
        </form>
      </details>
    </section>
  );
}
