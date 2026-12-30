import "server-only";
import {db} from "@/lib/programs";

/**
 * The last day a learner may open. Day-by-day programmes open one day at a time, at midnight in Kampala, on the same
 * count the reminders use: Day 1 on joining, then Day 2 two days after the joining date, Day 3 after three, and so on.
 * Self-paced programmes, and Ella's own team, see everything.
 */
export async function openThrough(user: string, program: string): Promise<number> {
  const [r] = await db()`select case when p.self_paced or ella.is_admin(${user}::uuid) then 100000
      else greatest(1, (now() at time zone 'Africa/Kampala')::date - (e.enrolled_at at time zone 'Africa/Kampala')::date) end as day
    from ella.programs p left join ella.program_enrollments e on e.program_id = p.id and e.user_id = ${user}::uuid where p.id = ${program}::uuid`;
  return Number(r?.day ?? 0);
}
/** Whether this lesson is open to this learner. One they already worked on stays open. */
export async function lessonOpen(user: string, program: string, lesson: string): Promise<boolean> {
  const through = await openThrough(user, program);
  const rows = await db()`select 1 from ella.program_lessons l where l.id = ${lesson}::uuid and l.program_id = ${program}::uuid and l.archived_at is null
    and (l.day <= ${through}::int or exists(select 1 from ella.program_progress g where g.lesson_id = l.id and g.user_id = ${user}::uuid)
      or exists(select 1 from ella.lesson_responses r where r.lesson_id = l.id and r.user_id = ${user}::uuid))`;
  return rows.length > 0;
}
