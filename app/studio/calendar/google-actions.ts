"use server";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { consent, enabled } from "@/lib/google-oauth";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/programs";
import { syncGoogle, connectGoogle } from "@/lib/google-calendar";
import { revalidatePath } from "next/cache";

export async function googleAction(previous: string, f: FormData) {
  const user = await requireAdmin(),
    action = f.get("action"),
    sql = db();
  let msg = "Calendar updated.";
  if (action === "connect") {
    try {
      if (
        !(await connectGoogle(user.id, String(f.get("address") || "").trim()))
      )
        return "A calendar is already linked. Refresh to see it.";
      msg = "Google Calendar connected.";
    } catch {
      return "Could not read this calendar. Check your Google Calendar secret iCal address and try again.";
    }
  } else {
    const [owner] =
      await sql`select owner_id from ella.google_schedule where id`;
    if (owner?.owner_id !== user.id)
      return "Only the person who connected this calendar can manage it.";
    if (action === "disconnect") {
      await sql`delete from ella.google_schedule where owner_id=${user.id}::uuid`;
      msg = "Disconnected. Google events no longer block your availability.";
    } else if (action === "refresh") {
      msg = (await syncGoogle(true))
        ? "Calendar refreshed."
        : "Google Calendar is unavailable. Check your connection.";
    } else if (action === "allow" || action === "restore") {
      const key = String(f.get("event"));
      if (!/^[0-9a-f]{64}$/.test(key)) return "Invalid event.";
      const result =
        await sql`update ella.google_schedule g set ignored=case when ${action}='allow' then array_append(array_remove(ignored,${key}),${key}) else array_remove(ignored,${key}) end where owner_id=${user.id}::uuid and exists(select from jsonb_array_elements(g.busy) x where x->>'key'=${key}) returning id`;
      if (!result.length) return "This event changed. Refresh the calendar.";
      msg =
        action === "allow"
          ? "Google block ignored for this occurrence."
          : "Google block restored.";
    } else return "Unknown action.";
  }
  revalidatePath("/studio/calendar");
  return msg;
}

export async function beginGoogle() {
  const user = await requireAdmin();
  if (!enabled()) redirect("/studio/calendar?google=setup");
  const state = randomBytes(32).toString("base64url"),
    verifier = randomBytes(48).toString("base64url");
  const jar = await cookies();
  jar.set(
    "__Host-ella-calendar",
    JSON.stringify({ user: user.id, state, verifier }),
    { httpOnly: true, secure: true, sameSite: "lax", maxAge: 600, path: "/" },
  );
  redirect(consent(state, verifier));
}
