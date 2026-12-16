import "server-only";
import {db} from "@/lib/programs";
import {deliverNotifications} from "@/lib/notification-deliver";

// Manual mobile money: members send money to the number set in Studio > Payments,
// then submit the transaction ID. An admin confirms it against their phone.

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

export const PHONE = /^\+?[0-9][0-9 ()-]{7,19}$/;
export const TRANSACTION = /^[A-Za-z0-9][A-Za-z0-9.\-]{3,39}$/;

/** Reads and validates the member's payment details. Throws an Error with a message for the member. */
export function readPayment(f: FormData) {
  const network = String(f.get("network") || "");
  const phone = String(f.get("payer_phone") || "").trim();
  const transaction = String(f.get("transaction_id") || "").trim();
  if (network !== "MTN" && network !== "Airtel") throw Error("Choose MTN or Airtel.");
  if (!PHONE.test(phone)) throw Error("Enter the phone number you paid from.");
  if (!TRANSACTION.test(transaction)) throw Error("Enter the transaction ID from your payment message.");
  return {network, phone, transaction};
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
    | {id: string; status: string; network: string; transaction_id: string; amount_ugx: string; review_note: string; created_at: string}
    | undefined;
}

/** Tells every admin that a payment is waiting, in the app, by email and by push. */
export async function notifyAdminsOfPayment(actor: string, body: string) {
  const rows = await db()`insert into ella.community_notifications (user_id, title, body, action_path)
    select a.user_id, 'Payment to confirm', ${body}, '/studio/payments'
    from ella.consultation_admin_recipients() a where a.user_id <> ${actor}::uuid returning id`;
  try { await deliverNotifications(rows.map(r => String(r.id)), "Payment to confirm"); } catch {}
}
