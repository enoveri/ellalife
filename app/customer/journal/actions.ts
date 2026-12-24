"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {db, member, uuid, field} from "@/lib/programs";
import {Say, tell} from "@/lib/say";
import {promptAt} from "@/lib/journal";
import {deliverNotifications} from "@/lib/notification-deliver";

/** Creates or updates a journal entry. Sharing with Ella is opt-in per entry. */
export async function saveEntry(f: FormData) {
  return tell(async () => {
  const u = await member();
  const raw = String(f.get("id") || "");
  const id = raw ? uuid(raw) : null;
  const title = field(f, "title", 150);
  const body = String(f.get("body") || "").trim().slice(0, 20000);
  const goalRaw = String(f.get("goal") || "");
  const goal = goalRaw ? uuid(goalRaw) : null;
  const share = f.get("share") === "on";
  if (!body) throw new Say("Write something before saving.");
  const s = db();
  let entry: string;
  let newlyShared = false;
  if (id) {
    const r = await s`with before as (select shared_at from ella.journal_entries where id = ${id}::uuid and user_id = ${u.id}::uuid)
      update ella.journal_entries j set title = ${title}, body = ${body},
        plan_id = (select g.id from ella.plans g where g.id = ${goal}::uuid and g.user_id = ${u.id}::uuid),
        shared_at = case when ${share} then coalesce(j.shared_at, now()) else null end, updated_at = now()
      where j.id = ${id}::uuid and j.user_id = ${u.id}::uuid
      returning j.id, (select shared_at from before) is null and ${share} as newly_shared`;
    if (!r[0]) throw new Say("This entry was deleted. Copy your words and start a new one.");
    entry = String(r[0].id);
    newlyShared = !!r[0].newly_shared;
  } else {
    const r = await s`insert into ella.journal_entries (user_id, title, body, prompt, plan_id, shared_at)
      values (${u.id}::uuid, ${title}, ${body}, ${promptAt(f.get("prompt"))},
        (select g.id from ella.plans g where g.id = ${goal}::uuid and g.user_id = ${u.id}::uuid),
        case when ${share} then now() end)
      returning id`;
    entry = String(r[0].id);
    newlyShared = share;
  }
  if (newlyShared) {
    const rows = await s`insert into ella.community_notifications (user_id, title, body, action_path)
      select a.user_id, 'Journal reflection shared', ${(u.name || "A member") + " shared a journal reflection with you."}, ${"/studio/clients/" + u.id}
      from ella.consultation_admin_recipients() a where a.user_id <> ${u.id}::uuid returning id`;
    try { await deliverNotifications(rows.map(r => String(r.id)), "Journal reflection shared"); } catch {}
  }
  revalidatePath("/customer/journal");
  revalidatePath("/studio/clients/" + u.id);
  redirect("/customer/journal/" + entry + "?saved=1");
  });
}

export async function deleteEntry(f: FormData) {
  const u = await member();
  const id = uuid(f.get("id"));
  await db()`delete from ella.journal_entries where id = ${id}::uuid and user_id = ${u.id}::uuid`;
  revalidatePath("/customer/journal");
  revalidatePath("/studio/clients/" + u.id);
  redirect("/customer/journal");
}
