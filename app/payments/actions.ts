"use server";
import {revalidatePath} from "next/cache";
import {db, member, uuid} from "@/lib/programs";
import {products} from "@/lib/products";
import {readPayment, paymentError, notifyAdminsOfPayment, ugx, orderNumber, PHONE} from "@/lib/payments";

export type PayState = {ok?: boolean; error?: string};

/** A member submits the transaction ID for a program, consultation or order they paid for by mobile money. */
export async function submitPayment(_: PayState, f: FormData): Promise<PayState> {
  const u = await member();
  let kind: string, ref: string, p: ReturnType<typeof readPayment>;
  try {
    kind = String(f.get("kind"));
    ref = uuid(f.get("ref"));
    p = readPayment(f);
  } catch (e) {
    return {error: (e as Error).message};
  }
  const s = db();
  let what = "";
  let amount = 0;
  try {
    if (kind === "program") {
      const r = await s`with pay as (
          insert into ella.payments (user_id, kind, ref_id, amount_ugx, network, payer_phone, transaction_id)
          select ${u.id}::uuid, 'program', p.id, p.price_ugx, ${p.network}, ${p.phone}, ${p.transaction}
          from ella.programs p
          where p.id = ${ref}::uuid and p.published and p.price_ugx > 0
            and not exists (select 1 from ella.program_enrollments e where e.program_id = p.id and e.user_id = ${u.id}::uuid)
          returning ref_id, amount_ugx, transaction_id),
        req as (
          insert into ella.program_enrollment_requests (program_id, user_id, price_ugx, reference)
          select ref_id, ${u.id}::uuid, amount_ugx, transaction_id from pay
          on conflict (program_id, user_id) do update set status = 'Pending', reference = excluded.reference,
            price_ugx = excluded.price_ugx, reviewed_at = null, reviewed_by = null
          returning program_id)
        select pay.amount_ugx, p.title from pay join ella.programs p on p.id = pay.ref_id`;
      if (!r[0]) return {error: "This program can't be paid for right now. You may already be enrolled."};
      what = "the program " + r[0].title;
      amount = Number(r[0].amount_ugx);
      revalidatePath("/programs/" + ref);
      revalidatePath("/studio/programs/" + ref);
    } else if (kind === "consultation") {
      const r = await s`insert into ella.payments (user_id, kind, ref_id, amount_ugx, network, payer_phone, transaction_id)
        select ${u.id}::uuid, 'consultation', c.id, c.fee_ugx, ${p.network}, ${p.phone}, ${p.transaction}
        from ella.goal_consultations c
        where c.id = ${ref}::uuid and c.user_id = ${u.id}::uuid and c.fee_ugx is not null and c.status <> 'Closed'
          and not exists (select 1 from ella.payments x where x.kind = 'consultation' and x.ref_id = c.id and x.status = 'Confirmed')
        returning amount_ugx, (select goal_title from ella.goal_consultations where id = ${ref}::uuid) as title`;
      if (!r[0]) return {error: "This consultation has no payment due."};
      what = "the consultation \"" + r[0].title + "\"";
      amount = Number(r[0].amount_ugx);
      revalidatePath("/customer/consultations/" + ref);
      revalidatePath("/studio/consultations/" + ref);
    } else if (kind === "order") {
      const r = await s`insert into ella.payments (user_id, kind, ref_id, amount_ugx, network, payer_phone, transaction_id)
        select ${u.id}::uuid, 'order', o.id, o.subtotal, ${p.network}, ${p.phone}, ${p.transaction}
        from ella.orders o
        where o.id = ${ref}::uuid and o.user_id = ${u.id}::uuid and o.payment_status = 'Pending' and o.status <> 'Cancelled'
        returning amount_ugx`;
      if (!r[0]) return {error: "This order has no payment due."};
      what = "order #" + orderNumber(ref);
      amount = Number(r[0].amount_ugx);
      revalidatePath("/customer/orders/" + ref);
      revalidatePath("/studio/orders");
    } else {
      return {error: "Unknown payment."};
    }
  } catch (e) {
    const msg = paymentError(e);
    if (msg) return {error: msg};
    throw e;
  }
  revalidatePath("/studio/payments");
  revalidatePath("/studio", "layout");
  await notifyAdminsOfPayment(u.id, `${u.name || "A member"} sent ${ugx(amount)} by ${p.network} for ${what}. Transaction ID ${p.transaction}.`);
  return {ok: true};
}

export type OrderInput = {
  requestKey: string;
  lines: {id: string; qty: number}[];
  contact: {name: string; phone: string; email: string; town: string; address: string};
  delivery: string;
  network: string;
  payerPhone: string;
  transactionId: string;
};

/** Creates a shop order together with its mobile money payment. Prices always come from the server. */
export async function placeOrder(input: OrderInput): Promise<{id?: string; error?: string}> {
  const u = await member();
  let key: string, p: ReturnType<typeof readPayment>;
  try {
    key = uuid(input.requestKey);
    const f = new FormData();
    f.set("network", input.network);
    f.set("payer_phone", input.payerPhone);
    f.set("transaction_id", input.transactionId);
    p = readPayment(f);
  } catch (e) {
    return {error: (e as Error).message};
  }
  const catalog = new Map(products.map(x => [x.id, x]));
  const merged = new Map<string, number>();
  for (const l of Array.isArray(input.lines) ? input.lines : []) {
    const qty = Math.floor(Number(l?.qty));
    if (!catalog.has(String(l?.id)) || !(qty >= 1 && qty <= 99)) return {error: "Your bag has an item that is no longer available. Please review your bag."};
    merged.set(String(l.id), Math.min(99, (merged.get(String(l.id)) || 0) + qty));
  }
  if (!merged.size || merged.size > 50) return {error: "Your bag is empty."};
  const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
  const contact = {
    name: clip(input.contact?.name, 120), phone: clip(input.contact?.phone, 30), email: clip(input.contact?.email, 200),
    town: clip(input.contact?.town, 120), address: clip(input.contact?.address, 500),
  };
  if (!contact.name || !PHONE.test(contact.phone) || !contact.town) return {error: "Add your name, phone number and town."};
  const method = input.delivery === "Pickup" ? "Pickup" : "Delivery";
  const ids = [...merged.keys()];
  const qtys = ids.map(id => merged.get(id)!);
  const prices = ids.map(id => catalog.get(id)!.price);
  const subtotal = ids.reduce((sum, id, i) => sum + prices[i] * qtys[i], 0);
  const id = crypto.randomUUID();
  const s = db();
  try {
    await s.transaction([
      s`insert into ella.orders (id, user_id, subtotal, delivery, request_key) values (${id}::uuid, ${u.id}::uuid, ${subtotal}, ${JSON.stringify({...contact, method})}::jsonb, ${key}::uuid)`,
      s`insert into ella.order_items (order_id, product_id, quantity, unit_price)
        select ${id}::uuid, x.product_id, x.quantity, x.unit_price
        from unnest(${ids}::text[], ${qtys}::int[], ${prices}::bigint[]) as x(product_id, quantity, unit_price)`,
      s`insert into ella.payments (user_id, kind, ref_id, amount_ugx, network, payer_phone, transaction_id)
        values (${u.id}::uuid, 'order', ${id}::uuid, ${subtotal}, ${p.network}, ${p.phone}, ${p.transaction})`,
    ]);
  } catch (e) {
    const x = e as {code?: string; constraint?: string; message?: string};
    if (x?.code === "23505" && /ella_order_request_key/.test(String(x.constraint || x.message))) {
      // The same checkout was submitted twice: return the order that was already created.
      const existing = await s`select id from ella.orders where user_id = ${u.id}::uuid and request_key = ${key}::uuid`;
      if (existing[0]) return {id: String(existing[0].id)};
    }
    const msg = paymentError(e);
    if (msg) return {error: msg};
    throw e;
  }
  revalidatePath("/customer");
  revalidatePath("/studio/orders");
  revalidatePath("/studio/payments");
  revalidatePath("/studio", "layout");
  await notifyAdminsOfPayment(u.id, `${u.name || "A member"} placed order #${orderNumber(id)} and sent ${ugx(subtotal)} by ${p.network}. Transaction ID ${p.transaction}.`);
  return {id};
}
