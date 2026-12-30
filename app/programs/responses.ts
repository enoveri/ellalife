"use server";
import { db, member, uuid } from "@/lib/programs";
import { answersFor, parseBlocks } from "@/lib/curriculum";
import { revalidatePath } from "next/cache";
import { lessonOpen } from "@/lib/lesson-access";
import { Say } from "@/lib/say";
const no = (message: string) => ({ ok: false, message });
export async function saveResponses(f: FormData): Promise<{ ok: boolean; message: string }> {
  const user = await member(),
    lesson = uuid(f.get("lesson")),
    id = uuid(f.get("program")),
    s = db();
  const [row] =
    await s`select l.blocks,l.title from ella.program_lessons l join ella.programs p on p.id=l.program_id join ella.program_enrollments e on e.program_id=p.id where l.id=${lesson}::uuid and p.id=${id}::uuid and l.archived_at is null and e.user_id=${user.id}::uuid`;
  if (!row) return no("This activity is no longer available.");
  if (!(await lessonOpen(user.id, id, lesson))) return no("This day isn't open yet.");
  const blocks = parseBlocks(JSON.stringify(row.blocks));
  let answers: Record<string, string>;
  try {
    answers = answersFor(blocks, f);
  } catch (e) {
    if (e instanceof Say) return no("One of your answers is too long. Shorten it and save again.");
    throw e;
  }
  const journal = f.get("journal") === "yes";
  const note = blocks
    .filter((b) => answers[b.id])
    .map((b) => b.text + "\n" + (b.kind === "task" ? "✓" : answers[b.id]))
    .join("\n\n");
  if (journal && (!note || note.length > 20000))
    return no("Write an answer first, up to 20,000 characters. You can also save without a journal copy.");
  const saved = await s`with saved as (
 insert into ella.lesson_responses(user_id,lesson_id,answers)
 select e.user_id,l.id,${JSON.stringify(answers)}::jsonb from ella.program_lessons l join ella.program_enrollments e on e.program_id=l.program_id join ella.programs p on p.id=l.program_id
 where l.id=${lesson}::uuid and p.id=${id}::uuid and e.user_id=${user.id}::uuid and l.archived_at is null and l.blocks=${JSON.stringify(row.blocks)}::jsonb
 on conflict(user_id,lesson_id) do update set answers=excluded.answers,updated_at=now() returning user_id),
 entry as (insert into ella.journal_entries(user_id,title,body) select user_id,left(${row.title}::text,150),${note} from saved where ${journal}::boolean)
 select user_id from saved`;
  if (!saved.length) return no("The lesson changed. Refresh to continue.");
  revalidatePath("/customer/journal");
  return { ok: true, message: journal ? "Saved with a private journal copy." : "Saved privately." };
}
