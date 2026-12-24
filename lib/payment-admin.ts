import "server-only";
import {revalidatePath} from "next/cache";
import {db, field} from "@/lib/programs";
import {PHONE, TRANSACTION, orderMoney, ugx} from "@/lib/payments";
import {deliverNotifications} from "@/lib/notification-deliver";

// Ella's manual overrides: recording payments herself, editing payments and
// orders, and giving or removing program access. Every change goes to ella.audit_log.

type Sql = ReturnType<typeof db>;
export type Entity = "order" | "payment" | "enrollment";

/** A query that records one manual change. Run it in the same transaction as the change. */
export function audit(s: Sql, actor: string, entity: Entity, id: string, action: string, detail: Record<string, unknown> = {}) {
  return s`insert into ella.audit_log (actor, entity, entity_id, action, detail)
    values (${actor}::uuid, ${entity}, ${id}::uuid, ${action}, ${JSON.stringify(detail)}::jsonb)`;
}

/**
 * A query that unlocks what a confirmed payment was for: program access (and its
 * request approved) or, once the full total is in, a paid order. Consultations need nothing more: their paid
 * state is the confirmed payment itself. Does nothing unless the payment is Confirmed.
 */
export function paymentEffects(s: Sql, payment: string, admin: string) {
  return s`with p as (select * from ella.payments where id = ${payment}::uuid and status = 'Confirmed'),
    req as (
      update ella.program_enrollment_requests r set status = 'Approved', reviewed_at = now(), reviewed_by = ${admin}::uuid
      from p where p.kind = 'program' and r.program_id = p.ref_id and r.user_id = p.user_id and r.status <> 'Approved' returning r.program_id),
    enrolled as (
      insert into ella.program_enrollments (program_id, user_id)
      select ref_id, user_id from p where kind = 'program' on conflict do nothing returning program_id)
    update ella.orders o set payment_status = 'Paid', status = case when o.status = 'Processing' then 'Confirmed' else o.status end,
      updated_at = now(), updated_by = ${admin}::uuid
    from p cross join lateral (select sum(x.amount_ugx) as received from ella.payments x where x.kind = 'order' and x.ref_id = p.ref_id and x.status = 'Confirmed') m
    where p.kind = 'order' and o.id = p.ref_id and o.payment_status = 'Pending' and m.received >= o.subtotal + o.delivery_fee`;
}

/**
 * A query that undoes a paid order when its confirmed payments no longer cover the total.
 * Run it only when a payment's amount or status changed.
 * Program access is left alone: Ella removes it herself from the client's profile.
 */
export function unpayOrderIfShort(s: Sql, payment: string, admin: string) {
  return s`update ella.orders o set payment_status = 'Pending', updated_at = now(), updated_by = ${admin}::uuid
    from ella.payments p
    where p.id = ${payment}::uuid and p.kind = 'order' and o.id = p.ref_id and o.payment_status = 'Paid'
      and coalesce((select sum(x.amount_ugx) from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status = 'Confirmed'), 0) < o.subtotal + o.delivery_fee`;
}

/** What to tell a member once a payment for their order is confirmed: all paid, some left, or a refund. */
export async function orderPaidMessage(order: string) {
  const [o] = await db()`select o.*, (select coalesce(sum(x.amount_ugx), 0) from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status = 'Confirmed') as received
    from ella.orders o where o.id = ${order}::uuid`;
  const m = o ? orderMoney(o as Parameters<typeof orderMoney>[0]) : null;
  if (m?.refund) return `Ella received ${ugx(m.refund)} for this order, but the order was cancelled. She will be in touch about your refund.`;
  if (m?.part && m.due) return `Ella received ${ugx(m.received)}. ${ugx(m.due)} is left to pay for this order.`;
  return "Your payment is confirmed. Ella will be in touch about delivery.";
}

export function pathFor(kind: string, ref: string) {
  return kind === "program" ? "/programs/" + ref : kind === "order" ? "/customer/orders/" + ref : "/customer/consultations/" + ref;
}

/** Sends one member an in-app, email and push notification. */
export async function notifyMember(user: string, title: string, body: string, path: string) {
  const rows = await db()`insert into ella.community_notifications (user_id, title, body, action_path)
    values (${user}::uuid, ${title}, ${body}, ${path}) returning id`;
  try { await deliverNotifications(rows.map(r => String(r.id)), title); } catch {}
}

export function refreshPayments(kind?: string, ref?: string, user?: string) {
  revalidatePath("/studio/payments");
  revalidatePath("/studio/orders");
  revalidatePath("/studio", "layout");
  if (user) revalidatePath("/studio/clients/" + user);
  if (kind === "program" && ref) { revalidatePath("/programs/" + ref); revalidatePath("/studio/programs/" + ref); }
  if (kind === "consultation" && ref) { revalidatePath("/customer/consultations/" + ref); revalidatePath("/studio/consultations/" + ref); }
  if (kind === "order" && ref) { revalidatePath("/customer/orders/" + ref); revalidatePath("/studio/orders/" + ref); revalidatePath("/customer"); }
}

const NETWORKS = ["MTN", "Airtel"];

/** Reads the payment details Ella types in. She can leave anything blank except the amount. */
export function readManualPayment(f: FormData) {
  const method = ["momo", "cash", "bank", "other"].includes(String(f.get("method"))) ? String(f.get("method")) : "cash";
  const network = method === "momo" ? String(f.get("network") || "") : "";
  if (method === "momo" && !NETWORKS.includes(network)) throw Error("Choose MTN or Airtel for a mobile money payment.");
  const phone = field(f, "payer_phone", 30);
  if (phone && !PHONE.test(phone)) throw Error("That phone number doesn't look right.");
  const reference = field(f, "transaction_id", 40);
  if (reference && method === "momo" && !TRANSACTION.test(reference)) throw Error("That transaction ID doesn't look right.");
  const amount = Math.round(Number(String(f.get("amount") || "").replace(/[ ,]/g, "")));
  return {
    method, network: network || null, phone: phone || null, name: field(f, "payer_name", 100),
    reference: reference || null, amount: Number.isFinite(amount) && amount > 0 && amount <= 100_000_000 ? amount : null,
    note: field(f, "note", 300),
  };
}
