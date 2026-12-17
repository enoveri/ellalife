"use server";
import {revalidatePath} from "next/cache";
import {requireAdmin} from "@/lib/auth/admin";
import {db, uuid, field} from "@/lib/programs";
import {audit, notifyMember} from "@/lib/payment-admin";

/** Adds a private coach note to a client's profile. Members never see these. */
export async function addClientNote(f: FormData) {
  const admin = await requireAdmin();
  const client = uuid(f.get("client"));
  const body = field(f, "body", 4000);
  if (!body) return;
  await db()`insert into ella.client_notes (client_id, author_id, body)
    select user_id, ${admin.id}::uuid, ${body} from ella.profiles where user_id = ${client}::uuid`;
  revalidatePath("/studio/clients/" + client);
}

export async function deleteClientNote(f: FormData) {
  await requireAdmin();
  const client = uuid(f.get("client"));
  const id = uuid(f.get("note"));
  await db()`delete from ella.client_notes where id = ${id}::uuid and client_id = ${client}::uuid`;
  revalidatePath("/studio/clients/" + client);
}

/** Ella gives a member access to a program, with or without a payment. */
export async function grantProgramAccess(f: FormData) {
  const admin = await requireAdmin();
  const client = uuid(f.get("client"));
  const program = uuid(f.get("program"));
  const s = db();
  const [added] = await s.transaction([
    s`insert into ella.program_enrollments (program_id, user_id)
      select p.id, ${client}::uuid from ella.programs p where p.id = ${program}::uuid
      on conflict do nothing returning program_id`,
    s`update ella.program_enrollment_requests set status = 'Approved', reviewed_at = now(), reviewed_by = ${admin.id}::uuid
      where program_id = ${program}::uuid and user_id = ${client}::uuid and status <> 'Approved'`,
    audit(s, admin.id, "enrollment", program, "access given", {user: client}),
  ]);
  revalidatePath("/studio/clients/" + client);
  revalidatePath("/studio/programs/" + program);
  revalidatePath("/programs/" + program);
  if (added[0]) {
    const t = (await s`select title from ella.programs where id = ${program}::uuid`)[0]?.title || "your program";
    await notifyMember(client, "You're in", `Ella gave you access to ${t}.`, "/programs/" + program);
  }
}

/** Ella removes a member's access to a program. Their progress is kept in case she gives it back. */
export async function removeProgramAccess(f: FormData) {
  const admin = await requireAdmin();
  const client = uuid(f.get("client"));
  const program = uuid(f.get("program"));
  const s = db();
  await s.transaction([
    s`delete from ella.program_enrollments where program_id = ${program}::uuid and user_id = ${client}::uuid`,
    audit(s, admin.id, "enrollment", program, "access removed", {user: client}),
  ]);
  revalidatePath("/studio/clients/" + client);
  revalidatePath("/studio/programs/" + program);
  revalidatePath("/programs/" + program);
}
