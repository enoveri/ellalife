"use server";
import {Say, tell} from "@/lib/say";
import {revalidatePath} from "next/cache";
import {requireAdmin} from "@/lib/auth/admin";
import {db, uuid, field} from "@/lib/programs";
import {redirect} from "next/navigation";
import {PHONE, paymentError, ugx} from "@/lib/payments";
import {audit, paymentEffects, unpayOrderIfShort, orderPaidMessage, notifyMember, pathFor, refreshPayments, readManualPayment} from "@/lib/payment-admin";

/** Where to send Ella back to after a form, with an error message if something was wrong. */
function back(f: FormData, error?: string): never {
  const raw = String(f.get("back") || "/studio/payments");
  const path = /^\/studio\/[A-Za-z0-9/_-]*$/.test(raw.split("#")[0]) ? raw.split("#")[0] : "/studio/payments";
  redirect(error ? path + "?error=" + encodeURIComponent(error) : path + "?saved=1");
}

const CONFIRMED: Record<string, string> = {
  program: "Your payment is confirmed and your program is ready.",
  consultation: "Your consultation payment is confirmed. Open it to see your next step.",
};
const confirmedText = async (kind: string, ref: string) => kind === "order" ? orderPaidMessage(ref) : CONFIRMED[kind];

/** Confirms a payment and unlocks what it was for: program access, a paid consultation, or a confirmed order. */
export async function confirmPayment(f: FormData) {
  const admin = await requireAdmin();
  const id = uuid(f.get("payment"));
  const s = db();
  const [rows] = await s.transaction([
    s`update ella.payments set status = 'Confirmed', reviewed_at = now(), reviewed_by = ${admin.id}::uuid
      where id = ${id}::uuid and status = 'Submitted' returning kind, ref_id, user_id`,
    paymentEffects(s, id, admin.id),
  ]);
  const p = rows[0];
  if (!p) return;
  refreshPayments(p.kind, p.ref_id, p.user_id);
  await notifyMember(p.user_id, "Payment confirmed", await confirmedText(p.kind, p.ref_id), pathFor(p.kind, p.ref_id));
}

/** Rejects a payment that can't be found on the phone; the member is told why and can submit again. */
export async function rejectPayment(f: FormData) {
  const admin = await requireAdmin();
  const id = uuid(f.get("payment"));
  const note = field(f, "note", 300) || "the payment could not be found";
  const rows = await db()`with p as (
      update ella.payments set status = 'Rejected', review_note = ${note}, reviewed_at = now(), reviewed_by = ${admin.id}::uuid
      where id = ${id}::uuid and status = 'Submitted' returning *),
    req as (
      update ella.program_enrollment_requests r set status = 'Declined', reviewed_at = now(), reviewed_by = ${admin.id}::uuid
      from p where p.kind = 'program' and r.program_id = p.ref_id and r.user_id = p.user_id and r.status = 'Pending' returning r.program_id)
    select kind, ref_id, user_id from p`;
  const p = rows[0];
  if (!p) return;
  refreshPayments(p.kind, p.ref_id, p.user_id);
  await notifyMember(p.user_id, "Payment not confirmed", "Ella could not confirm your payment: " + note + ". Please check the details and submit again.", pathFor(p.kind, p.ref_id));
}

const STATUSES = ["Submitted", "Confirmed", "Rejected"];

/** Ella corrects any payment: amount, who paid, how, and its status. Confirming unlocks; un-confirming an order marks it unpaid. */
export async function editPayment(f: FormData) {
  const admin = await requireAdmin();
  const id = uuid(f.get("payment"));
  const s = db();
  const before = (await s`select * from ella.payments where id = ${id}::uuid`)[0];
  if (!before) back(f, "That payment no longer exists.");
  let m: ReturnType<typeof readManualPayment>;
  try { m = readManualPayment(f); } catch (e) { back(f, (e as Error).message); }
  const status = STATUSES.includes(String(f.get("status"))) ? String(f.get("status")) : before.status;
  const amount = m.amount ?? Number(before.amount_ugx);
  const note = m.note;
  const after = {amount_ugx: amount, method: m.method, network: m.network, payer_phone: m.phone, payer_name: m.name, transaction_id: m.reference, status, review_note: note};
  const changed = Object.fromEntries(Object.entries(after)
    .filter(([k, v]) => String(v ?? "") !== String(before[k] ?? ""))
    .map(([k, v]) => [k, {from: before[k] ?? null, to: v}]));
  if (!Object.keys(changed).length) back(f);
  const reviewed = status !== before.status;
  try {
    await s.transaction([
      s`update ella.payments set amount_ugx = ${amount}, method = ${m.method}, network = ${m.network}, payer_phone = ${m.phone},
          payer_name = ${m.name}, transaction_id = ${m.reference}, status = ${status}, review_note = ${note},
          reviewed_at = case when ${reviewed} then now() else reviewed_at end,
          reviewed_by = case when ${reviewed} then ${admin.id}::uuid else reviewed_by end,
          updated_at = now(), updated_by = ${admin.id}::uuid
        where id = ${id}::uuid`,
      paymentEffects(s, id, admin.id),
      ...(changed.amount_ugx || changed.status ? [unpayOrderIfShort(s, id, admin.id)] : []),
      audit(s, admin.id, "payment", id, "edited", changed),
      ...(before.kind === "order" ? [audit(s, admin.id, "order", before.ref_id, "payment edited", {payment: id, ...changed})] : []),
    ]);
  } catch (e) {
    back(f, paymentError(e) || "That change couldn't be saved.");
  }
  refreshPayments(before.kind, before.ref_id, before.user_id);
  if (reviewed && status === "Confirmed") await notifyMember(before.user_id, "Payment confirmed", await confirmedText(before.kind, before.ref_id), pathFor(before.kind, before.ref_id));
  back(f);
}

/** Ella records a payment she received herself (cash, mobile money, bank). It counts as confirmed straight away. */
export async function recordPayment(f: FormData) {
  const admin = await requireAdmin();
  const [kind, rawRef] = String(f.get("for") || "").split(":");
  let ref: string, m: ReturnType<typeof readManualPayment>;
  try {
    if (!["program", "consultation", "order"].includes(kind)) throw Error("Choose what the payment is for.");
    ref = uuid(rawRef);
    m = readManualPayment(f);
  } catch (e) { back(f, (e as Error).message); }
  const s = db();
  // The member and the amount due come from the item itself.
  const item = (await s`
    select p.id, null::uuid as user_id, p.price_ugx as due from ella.programs p where ${kind} = 'program' and p.id = ${ref}::uuid
    union all select c.id, c.user_id, c.fee_ugx from ella.goal_consultations c where ${kind} = 'consultation' and c.id = ${ref}::uuid
    union all select o.id, o.user_id, case when m.received < o.subtotal + o.delivery_fee then o.subtotal + o.delivery_fee - m.received else o.subtotal + o.delivery_fee end
      from ella.orders o cross join lateral (select coalesce(sum(x.amount_ugx), 0) as received from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status = 'Confirmed') m
      where ${kind} = 'order' and o.id = ${ref}::uuid`)[0];
  const user = kind === "program" ? uuid(f.get("user")) : String(item?.user_id || "");
  if (!item || !user) back(f, "That item no longer exists.");
  // The member may have sent the same money in already: recording it again would count it twice.
  const [waiting] = await s`select amount_ugx from ella.payments where kind = ${kind} and ref_id = ${ref}::uuid and user_id = ${user}::uuid and status = 'Submitted'`;
  if (waiting && f.get("separate") !== "on") back(f, `This member already sent ${ugx(waiting.amount_ugx)} for this, and it is waiting for you in Payments. Confirm that one, or tick "This is a different payment" to record another.`);
  const amount = m.amount ?? Number(item.due || 0);
  if (!(amount > 0)) back(f, "Enter the amount received.");
  const id = crypto.randomUUID();
  try {
    await s.transaction([
      s`insert into ella.payments (id, user_id, kind, ref_id, amount_ugx, method, network, payer_phone, payer_name, transaction_id,
          status, review_note, reviewed_at, reviewed_by, recorded_by)
        values (${id}::uuid, ${user}::uuid, ${kind}, ${ref}::uuid, ${amount}, ${m.method}, ${m.network}, ${m.phone}, ${m.name}, ${m.reference},
          'Confirmed', ${m.note}, now(), ${admin.id}::uuid, ${admin.id}::uuid)`,
      paymentEffects(s, id, admin.id),
      audit(s, admin.id, "payment", id, "recorded", {kind, ref, amount, method: m.method}),
      ...(kind === "order" ? [audit(s, admin.id, "order", ref, "payment recorded", {payment: id, amount, method: m.method})] : []),
    ]);
  } catch (e) {
    back(f, paymentError(e) || "That payment couldn't be saved.");
  }
  refreshPayments(kind, ref, user);
  await notifyMember(user, "Payment received", await confirmedText(kind, ref), pathFor(kind, ref));
  back(f);
}

/** Saves the mobile money numbers members pay to. */
export async function savePaymentSettings(f: FormData) {
  return tell(async () => {
  const admin = await requireAdmin();
  const mtn = field(f, "mtn_number", 30), airtel = field(f, "airtel_number", 30);
  for (const n of [mtn, airtel]) if (n && !PHONE.test(n)) throw new Say("Enter phone numbers like 0772 123456 or +256 772 123456.");
  await db()`update ella.payment_settings set mtn_number = ${mtn}, mtn_name = ${field(f, "mtn_name", 100)},
    airtel_number = ${airtel}, airtel_name = ${field(f, "airtel_name", 100)}, instructions = ${field(f, "instructions", 600)},
    updated_at = now(), updated_by = ${admin.id}::uuid where id`;
  revalidatePath("/studio/payments");
  });
}
