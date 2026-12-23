"use server";
import { after } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { db, field, uuid } from "@/lib/programs";
import { notice, safeDay, safeLink } from "@/lib/consultations";
import { revalidatePath } from "next/cache";
export async function publishReport(f: FormData) {
  const u = await requireAdmin(),
    id = uuid(f.get("consultation")),
    report = field(f, "report", 5000),
    program = f.get("program") ? uuid(f.get("program")) : null;
  if (!report) return "Add a summary first.";
  const [row] =
    await db()`update ella.goal_consultations set report=${report},commitments=${field(f, "commitments", 2000)},reported_at=now(),updated_at=now(),follow_up=${safeDay(field(f, "follow", 10))}::date,resource_url=${safeLink(field(f, "url", 1800))},resource_title=${field(f, "resource", 150)},recommended_program=(select id from ella.programs where published and id=${program}::uuid) where id=${id}::uuid returning goal_id`;
  if (!row) return "Consultation unavailable.";
  after(async () => {
    await notice(id, u.id, "member", "Stella shared your consultation report");
  });
  for (const path of [
    "/customer",
    "/customer/targets/" + row.goal_id,
    "/studio/accountability",
    "/studio/consultations/" + id,
    "/customer/consultations/" + id,
  ])
    revalidatePath(path);
  return null;
}
