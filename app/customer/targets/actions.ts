"use server";
import { customer, safeDay, notice } from "@/lib/consultations";
import { db, uuid, field } from "@/lib/programs";
import { Say, tell } from "@/lib/say";
import { revalidatePath } from "next/cache";
export async function changeTarget(f: FormData) {
  return tell(async () => {
  const u = await customer(),
    id = uuid(f.get("goal")),
    op = f.get("op"),
    s = db(),
    val = (name: string, n = 700) => field(f, name, n);
  const [g] =
    await s`select case_id,share_progress,completed_at,blocked from ella.target_summary where id=${id}::uuid and user_id=${u.id}::uuid`;
  if (!g) throw new Say("This target is no longer available.");
  let alert = "";
  if (op === "edit") {
    await s`update ella.plans set baseline=${val("baseline")},outcome=${val("outcome")},obstacle=${val("obstacle")},motivation=${val("motivation")},next_action=${val("next_action", 250)},target_date=${safeDay(val("target_date", 10))}::date,reminders=${f.has("reminders")},share_progress=${!!g.case_id && f.has("share")},target_updated=now() where id=${id}::uuid and user_id=${u.id}::uuid`;
  } else if (op === "finish" || op === "reopen") {
    const r =
      await s`update ella.plans set completed_at=case when ${op === "finish"} then now() end,target_updated=now() where id=${id}::uuid and user_id=${u.id}::uuid and (completed_at is null)=${op === "finish"} returning id`;
    if (r.length && op === "finish") alert = "A member achieved their target";
  } else if (!g.completed_at) {
    if (op === "add" && val("title", 180))
      await s`insert into ella.target_milestones(goal_id,title,due_date) values(${id}::uuid,${val("title", 180)},${safeDay(val("due", 10))}::date)`;
    if (op === "toggle")
      await s`update ella.target_milestones set completed_at=case when ${f.has("complete")} then now() end where id=${uuid(f.get("step"))}::uuid and goal_id=${id}::uuid`;
    if (op === "review") {
      const percent = Number(f.get("percent")),
        blocked = f.get("status") === "blocked",
        note = val("note", 4000);
      if (
        !Number.isInteger(percent) ||
        percent < 0 ||
        percent > 100 ||
        !val("percent")
      )
        throw new Say("Enter your progress as a number from 0 to 100.");
      await s`with reviewed as (insert into ella.target_reviews(goal_id,percent,blocked) values(${id}::uuid,${percent},${blocked}) returning goal_id)
insert into ella.journal_entries(user_id,plan_id,title,body) select ${u.id}::uuid,goal_id,'Target check-in',${note} from reviewed where ${note}::text<>''`;
      if (blocked && !g.blocked) alert = "A member needs help with a target";
    }
  }
  if (alert && g.share_progress && g.case_id)
    await notice(g.case_id, u.id, "admins", alert);
  for (const path of [
    "/customer",
    "/customer/journal",
    "/customer/targets/" + id,
    "/studio/accountability",
  ])
    revalidatePath(path);
  });
}
