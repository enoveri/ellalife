"use server";
import { db, member, uuid } from "@/lib/programs";
import { answersFor, parseBlocks } from "@/lib/curriculum";
import { revalidatePath } from "next/cache";
export async function saveResponses(previous: string, f: FormData) {
  const user = await member(),
    lesson = uuid(f.get("lesson")),
    id = uuid(f.get("program")),
    s = db();
  const [row] =
    await s`select l.blocks,l.title from ella.program_lessons l join ella.programs p on p.id=l.program_id join ella.program_enrollments e on e.program_id=p.id where l.id=${lesson}::uuid and p.id=${id}::uuid and p.published and l.archived_at is null and e.user_id=${user.id}::uuid`;
  if (!row) return "This activity is no longer available.";
  const blocks = parseBlocks(JSON.stringify(row.blocks));
  const answers = answersFor(blocks, f);
  const journal = f.get("journal") === "yes";
  const note = blocks
    .filter((b) => answers[b.id])
    .map((b) => b.text + "\n" + (b.kind === "task" ? "✓" : answers[b.id]))
    .join("\n\n");
  if (journal && (!note || note.length > 20000))
    return "Journal copies need between 1 and 20,000 characters. You can save your work separately.";
  const saved = await s`with saved as (
 insert into ella.lesson_responses(user_id,lesson_id,answers)
 select e.user_id,l.id,${JSON.stringify(answers)}::jsonb from ella.program_lessons l join ella.program_enrollments e on e.program_id=l.program_id join ella.programs p on p.id=l.program_id
 where l.id=${lesson}::uuid and p.id=${id}::uuid and p.published and e.user_id=${user.id}::uuid and l.archived_at is null and l.blocks=${JSON.stringify(row.blocks)}::jsonb
 on conflict(user_id,lesson_id) do update set answers=excluded.answers,updated_at=now() returning user_id),
 entry as (insert into ella.journal_entries(user_id,title,body) select user_id,left(${row.title}::text,150),${note} from saved where ${journal}::boolean)
 select user_id from saved`;
  if (!saved.length) return "The lesson changed. Refresh to continue.";
  revalidatePath("/customer/journal");
  return journal ? "Saved with a private journal copy." : "Saved privately.";
}
