import "server-only";
import {db} from "@/lib/programs";
import {deliverNotifications} from "@/lib/notification-deliver";

// Manual mobile money: members send money to the number set in Studio > Payments,
// then tell us who paid (number, registered name, transaction ID if they have it).
// An admin confirms it against their phone. Shop orders can also be cash on delivery.

export type PayKind = "program" | "consultation" | "order";
export type Settings = {mtn_number: string; mtn_name: string; airtel_number: string; airtel_name: string; instructions: string};
export type Network = {network: "MTN" | "Airtel"; label: string; number: string; name: string};

const EMPTY: Settings = {mtn_number: "", mtn_name: "", airtel_number: "", airtel_name: "", instructions: ""};

export async function paymentSettings(): Promise<Settings> {
  const r = await db()`select mtn_number, mtn_name, airtel_number, airtel_name, instructions from ella.payment_settings where id`;
  return (r[0] as Settings | undefined) || EMPTY;
}

export function networks(s: Settings): Network[] {
  const out: Network[] = [];
  if (s.mtn_number) out.push({network: "MTN", label: "MTN Mobile Money", number: s.mtn_number, name: s.mtn_name});
  if (s.airtel_number) out.push({network: "Airtel", label: "Airtel Money", number: s.airtel_number, name: s.airtel_name});
  return out;
}

export const ugx = (n: unknown) => "UGX " + Number(n).toLocaleString("en-US");
export const orderNumber = (id: string) => id.slice(0, 8).toUpperCase();

/**
 * Where the money stands on a shop order. `received` is the sum of its confirmed payments.
 * due: what the member still has to pay. refund: money to send back because the order was cancelled.
 * "Paid" set by Ella settles the order whatever was received, e.g. when she gives a discount.
 */
export function orderMoney(o: {status: string; payment_status: string; subtotal: unknown; delivery_fee: unknown; received: unknown}) {
  const total = Number(o.subtotal) + Number(o.delivery_fee || 0), received = Number(o.received || 0);
  const part = received > 0 && received < total;
  return {
    total, received, part,
    due: o.payment_status !== "Pending" || o.status === "Cancelled" ? 0 : part ? total - received : total,
    refund: o.status === "Cancelled" && o.payment_status !== "Refunded" ? received : 0,
  };
}

/** Says so when members can't pay to this network, because Ella has not set a number for it. */
export async function networkClosed(network: string) {
  return networks(await paymentSettings()).some(n => n.network === network) ? null : `${network} payments aren't available right now. Please choose another way to pay.`;
}

export const PHONE = /^\+?[0-9][0-9 ()-]{7,19}$/;
export const TRANSACTION = /^[A-Za-z0-9][A-Za-z0-9.\-]{3,39}$/;

/** Reads and validates who paid by mobile money. Throws an Error with a message for the member.
 * The number and registered name identify the payer; the transaction ID helps but is optional. */
export function readPayment(f: FormData) {
  const network = String(f.get("network") || "");
  const phone = String(f.get("payer_phone") || "").trim();
  const name = String(f.get("payer_name") || "").trim().replace(/\s+/g, " ").slice(0, 100);
  const transaction = String(f.get("transaction_id") || "").trim();
  if (network !== "MTN" && network !== "Airtel") throw Error("Choose MTN or Airtel.");
  if (!PHONE.test(phone)) throw Error("Enter the mobile money number you paid from.");
  if (name.length < 2) throw Error("Enter the name registered on that mobile money number.");
  if (transaction && !TRANSACTION.test(transaction)) throw Error("That transaction ID doesn't look right. Copy it from your payment message, or leave it blank.");
  return {network, phone, name, transaction: transaction || null};
}

export const METHODS: Record<string, string> = {momo: "Mobile money", cash: "Cash", bank: "Bank", other: "Other"};

/** A short description of how a payment was made, e.g. "MTN · 0772 123456 · Jane Doe · ID 123". */
export function payerLine(p: {method?: string | null; network?: string | null; payer_phone?: string | null; payer_name?: string | null; transaction_id?: string | null}) {
  const how = p.method && p.method !== "momo" ? METHODS[p.method] || p.method : p.network || "Mobile money";
  return [how, p.payer_phone, p.payer_name, p.transaction_id ? "ID " + p.transaction_id : ""].filter(Boolean).join(" · ");
}

/** Turns a database error from a payment insert into a message for the member. */
export function paymentError(e: unknown) {
  const x = e as {code?: string; constraint?: string; message?: string};
  if (x?.code === "23505" && /payments_transaction_once/.test(String(x.constraint || x.message))) return "This transaction ID has already been submitted. Check the ID in your payment message.";
  if (x?.code === "23505" && /payments_one_open/.test(String(x.constraint || x.message))) return "You already have a payment awaiting confirmation for this.";
  return null;
}

export async function latestPayment(kind: PayKind, ref: string, user: string) {
  return (await db()`select * from ella.payments where kind = ${kind} and ref_id = ${ref}::uuid and user_id = ${user}::uuid order by created_at desc limit 1`)[0] as
    | {id: string; status: string; method: string; network: string | null; payer_phone: string | null; payer_name: string; transaction_id: string | null; amount_ugx: string; review_note: string; created_at: string}
    | undefined;
}

/** Tells every admin something needs their attention, in the app, by email and by push. */
export async function notifyAdmins(actor: string, title: string, body: string, path: string) {
  const rows = await db()`insert into ella.community_notifications (user_id, title, body, action_path)
    select a.user_id, ${title}, ${body}, ${path}
    from ella.consultation_admin_recipients() a where a.user_id <> ${actor}::uuid returning id`;
  try { await deliverNotifications(rows.map(r => String(r.id)), title); } catch {}
}

/** Tells every admin that a payment is waiting. */
export async function notifyAdminsOfPayment(actor: string, body: string) {
  await notifyAdmins(actor, "Payment to confirm", body, "/studio/payments");
}
