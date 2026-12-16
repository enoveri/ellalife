"use server";
import {revalidatePath} from "next/cache";
import {requireAdmin} from "@/lib/auth/admin";
import {db, uuid, field} from "@/lib/programs";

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
