"use server";
import { requireAdmin } from "@/lib/auth/admin";
import { Say, tell } from "@/lib/say";
import { db, field, uuid } from "@/lib/programs";
import { parseBlocks } from "@/lib/curriculum";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

function position(f: FormData) {
  const n = Number(f.get("position"));
  if (!Number.isInteger(n) || n < 1 || n > 99999)
    throw new Say("The order must be a number from 1 to 99999.");
  return n;
}
function refresh(id: string) {
  revalidatePath("/studio/programs/" + id);
  revalidatePath("/programs/" + id);
  revalidatePath("/customer");
}
export async function saveModule(f: FormData) {
  return tell(async () => {
  await requireAdmin();
  const id = uuid(f.get("program")),
    title = field(f, "title", 150),
    pos = position(f);
  if (!title) throw new Say("Name your module");
  if (f.get("module"))
    await db()`update ella.program_modules set title=${title},position=${pos} where program_id=${id}::uuid and id=${uuid(f.get("module"))}::uuid`;
  else
    await db()`insert into ella.program_modules(program_id,title,position) values(${id}::uuid,${title},${pos})`;
  refresh(id);
  });
}
export async function saveLesson(f: FormData) {
  return tell(async () => {
  await requireAdmin();
  const id = uuid(f.get("program")),
    lesson = f.get("lesson") ? uuid(f.get("lesson")) : null;
  const moduleId = f.get("module") ? uuid(f.get("module")) : null,
    title = field(f, "title", 150),
    pos = position(f);
  const body = String(f.get("body") || "").trim(),
    blocks = JSON.stringify(parseBlocks(String(f.get("blocks") || "[]")));
  const day = Number(f.get("day") || 1);
  if (
    !title ||
    (!body && blocks === "[]") ||
    body.length > 30000 ||
    !Number.isInteger(day) ||
    day < 1
  )
    throw new Say("Check the lesson title, content and day");
  const rows =
    await db()`insert into ella.program_lessons(id,program_id,module_id,position,title,body,blocks,day)
 select coalesce(${lesson}::uuid,gen_random_uuid()),p.id,${moduleId}::uuid,${pos},${title},${body},${blocks}::jsonb,case when p.self_paced then 1 else ${day}::int end
 from ella.programs p where p.id=${id}::uuid and (p.self_paced or ${day}<=p.duration_days)
 and (${lesson}::uuid is null or exists(select 1 from ella.program_lessons where id=${lesson}::uuid and program_id=p.id))
 on conflict(id) do update set title=excluded.title,body=excluded.body,module_id=excluded.module_id,position=excluded.position,day=excluded.day,blocks=excluded.blocks
 where program_lessons.program_id=excluded.program_id returning id`;
  if (!rows.length) throw new Say("That day is outside the program, or the lesson was removed.");
  refresh(id);
  });
}

// Copy only curriculum and active resources. Never copy people, responses or scheduled meetings.
export async function duplicate(f: FormData) {
  await requireAdmin();
  const id = uuid(f.get("program"));
  const [draft] = await db()`with draft as (
 insert into ella.programs(title,description,duration_days,self_paced,price_ugx,category,art_id,published)
 select left('Copy of '||title,150),description,duration_days,self_paced,price_ugx,category,art_id,false from ella.programs where id=${id}::uuid returning id),
 modules as materialized (select *,gen_random_uuid() as fresh from ella.program_modules where program_id=${id}::uuid),
 new_modules as (insert into ella.program_modules(id,program_id,title,position) select m.fresh,d.id,m.title,m.position from modules m cross join draft d returning id),
 lessons as materialized (select *,gen_random_uuid() as fresh from ella.program_lessons where program_id=${id}::uuid and archived_at is null),
 new_lessons as (insert into ella.program_lessons(id,program_id,module_id,title,body,blocks,day,position)
 select l.fresh,d.id,m.fresh,l.title,l.body,l.blocks,l.day,l.position from lessons l cross join draft d left join modules m on m.id=l.module_id returning id),
 files as (insert into ella.program_resources(program_id,lesson_id,title,description,kind,file_name,file_data,external_url)
 select d.id,l.fresh,r.title,r.description,r.kind,r.file_name,r.file_data,r.external_url from ella.program_resources r cross join draft d left join lessons l on l.id=r.lesson_id
 where r.program_id=${id}::uuid and r.archived_at is null and (r.lesson_id is null or l.fresh is not null))
 select id from draft`;
  if (!draft) throw Error("Program unavailable");
  redirect("/studio/programs/" + draft.id);
}

