"use server";
import {revalidatePath} from "next/cache";
import {requireAdmin} from "@/lib/auth/admin";
import {db, uuid, field} from "@/lib/programs";
import {deliverNotifications} from "@/lib/notification-deliver";
import {PHONE} from "@/lib/payments";

function refresh(kind?: string, ref?: string) {
  revalidatePath("/studio/payments");
  revalidatePath("/studio/orders");
  revalidatePath("/studio", "layout");
  if (kind === "program" && ref) { revalidatePath("/programs/" + ref); revalidatePath("/studio/programs/" + ref); }
  if (kind === "consultation" && ref) { revalidatePath("/customer/consultations/" + ref); revalidatePath("/studio/consultations/" + ref); }
  if (kind === "order" && ref) { revalidatePath("/customer/orders/" + ref); revalidatePath("/customer"); }
}

/** Confirms a payment and unlocks what it was for: program access, a paid consultation, or a confirmed order. */
export async function confirmPayment(f: FormData) {
  const admin = await requireAdmin();
  const id = uuid(f.get("payment"));
  const rows = await db()`with p as (
      update ella.payments set status = 'Confirmed', reviewed_at = now(), reviewed_by = ${admin.id}::uuid
      where id = ${id}::uuid and status = 'Submitted' returning *),
    req as (
      update ella.program_enrollment_requests r set status = 'Approved', reviewed_at = now(), reviewed_by = ${admin.id}::uuid
      from p where p.kind = 'program' and r.program_id = p.ref_id and r.user_id = p.user_id returning r.program_id),
    enrolled as (
      insert into ella.program_enrollments (program_id, user_id)
      select ref_id, user_id from p where kind = 'program' on conflict do nothing returning program_id),
    ord as (
      update ella.orders o set payment_status = 'Paid', status = case when o.status = 'Processing' then 'Confirmed' else o.status end
      from p where p.kind = 'order' and o.id = p.ref_id returning o.id)
    insert into ella.community_notifications (user_id, title, body, action_path)
    select p.user_id, 'Payment confirmed',
      case p.kind when 'program' then 'Your payment is confirmed and your program is ready.'
                  when 'order' then 'Your payment is confirmed. Ella will be in touch about delivery.'
                  else 'Your consultation payment is confirmed.' end,
      case p.kind when 'program' then '/programs/' || p.ref_id
                  when 'order' then '/customer/orders/' || p.ref_id
                  else '/customer/consultations/' || p.ref_id end
    from p returning id, action_path`;
  const path = String(rows[0]?.action_path || "");
  refresh(path.startsWith("/programs/") ? "program" : path.includes("/orders/") ? "order" : "consultation", path.split("/").pop());
  try { await deliverNotifications(rows.map(r => String(r.id)), "Payment confirmed"); } catch {}
}

/** Rejects a payment that can't be found on the phone; the member is told why and can submit again. */
export async function rejectPayment(f: FormData) {
  const admin = await requireAdmin();
  const id = uuid(f.get("payment"));
  const note = field(f, "note", 300) || "the transaction ID could not be matched to a payment";
  const rows = await db()`with p as (
      update ella.payments set status = 'Rejected', review_note = ${note}, reviewed_at = now(), reviewed_by = ${admin.id}::uuid
      where id = ${id}::uuid and status = 'Submitted' returning *),
    req as (
      update ella.program_enrollment_requests r set status = 'Declined', reviewed_at = now(), reviewed_by = ${admin.id}::uuid
      from p where p.kind = 'program' and r.program_id = p.ref_id and r.user_id = p.user_id and r.status = 'Pending' returning r.program_id)
    insert into ella.community_notifications (user_id, title, body, action_path)
    select p.user_id, 'Payment not confirmed', 'Ella could not confirm your payment: ' || ${note} || '. Please check the details and submit again.',
      case p.kind when 'program' then '/programs/' || p.ref_id
                  when 'order' then '/customer/orders/' || p.ref_id
                  else '/customer/consultations/' || p.ref_id end
    from p returning id, action_path`;
  const path = String(rows[0]?.action_path || "");
  refresh(path.startsWith("/programs/") ? "program" : path.includes("/orders/") ? "order" : "consultation", path.split("/").pop());
  try { await deliverNotifications(rows.map(r => String(r.id)), "Payment not confirmed"); } catch {}
}

/** Saves the mobile money numbers members pay to. */
export async function savePaymentSettings(f: FormData) {
  const admin = await requireAdmin();
  const mtn = field(f, "mtn_number", 30), airtel = field(f, "airtel_number", 30);
  for (const n of [mtn, airtel]) if (n && !PHONE.test(n)) throw Error("Enter phone numbers like 0772 123456 or +256 772 123456");
  await db()`update ella.payment_settings set mtn_number = ${mtn}, mtn_name = ${field(f, "mtn_name", 100)},
    airtel_number = ${airtel}, airtel_name = ${field(f, "airtel_name", 100)}, instructions = ${field(f, "instructions", 600)},
    updated_at = now(), updated_by = ${admin.id}::uuid where id`;
  revalidatePath("/studio/payments");
}
