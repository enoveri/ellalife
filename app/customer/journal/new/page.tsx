import Link from "next/link";
import {db, member} from "@/lib/programs";
import {promptAt} from "@/lib/journal";
import {JournalEditor} from "@/components/journal-editor";
import {ArrowLeft} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NewEntry({searchParams}: {searchParams: Promise<{prompt?: string}>}) {
  const u = await member();
  const raw = (await searchParams).prompt;
  const prompt = raw !== undefined ? promptAt(raw) : "";
  const goals = await db()`select id, title from ella.plans where user_id = ${u.id}::uuid and completed_at is null order by target_date nulls last, id`;
  return (
    <section className="mx-auto max-w-3xl space-y-5 p-5 py-8">
      <Link href="/customer/journal" className="flex items-center gap-2 text-sm underline"><ArrowLeft size={16} /> My journal</Link>
      <h1 className="font-display text-4xl">New entry</h1>
      <JournalEditor prompt={prompt || undefined} promptIndex={prompt ? Number(raw) : undefined}
        goals={goals.map(g => ({id: String(g.id), title: String(g.title)}))} />
    </section>
  );
}
