"use server";
import {revalidatePath} from "next/cache";
import {db, member, uuid} from "@/lib/programs";
import {readPayment, networkClosed, paymentError, notifyAdmins, notifyAdminsOfPayment, ugx, orderNumber, payerLine} from "@/lib/payments";
import {readDelivery, placeLine, type Delivery} from "@/lib/delivery";

export type PayState = {ok?: boolean; error?: string};

/** A member tells Ella who paid (number, registered name, transaction ID if they have it) for a program, consultation or order. */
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
  const closed = await networkClosed(p.network);
  if (closed) return {error: closed};
  const s = db();
  let what = "";
  let amount = 0;
  try {
    if (kind === "program") {
      const r = await s`with pay as (
          insert into ella.payments (user_id, kind, ref_id, amount_ugx, method, network, payer_phone, payer_name, transaction_id)
          select ${u.id}::uuid, 'program', p.id, p.price_ugx, 'momo', ${p.network}, ${p.phone}, ${p.name}, ${p.transaction}
          from ella.programs p
          where p.id = ${ref}::uuid and p.published and p.price_ugx > 0
            and not exists (select 1 from ella.program_enrollments e where e.program_id = p.id and e.user_id = ${u.id}::uuid)
          returning ref_id, amount_ugx, coalesce(transaction_id, payer_name || ' ' || payer_phone) as reference),
        req as (
          insert into ella.program_enrollment_requests (program_id, user_id, price_ugx, reference)
          select ref_id, ${u.id}::uuid, amount_ugx, reference from pay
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
      const r = await s`insert into ella.payments (user_id, kind, ref_id, amount_ugx, method, network, payer_phone, payer_name, transaction_id)
        select ${u.id}::uuid, 'consultation', c.id, c.fee_ugx, 'momo', ${p.network}, ${p.phone}, ${p.name}, ${p.transaction}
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
      const r = await s`insert into ella.payments (user_id, kind, ref_id, amount_ugx, method, network, payer_phone, payer_name, transaction_id)
        select ${u.id}::uuid, 'order', o.id, case when m.received < o.subtotal + o.delivery_fee then o.subtotal + o.delivery_fee - m.received else o.subtotal + o.delivery_fee end, 'momo', ${p.network}, ${p.phone}, ${p.name}, ${p.transaction}
        from ella.orders o cross join lateral (select coalesce(sum(x.amount_ugx), 0) as received from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status = 'Confirmed') m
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
  await notifyAdminsOfPayment(u.id, `${u.name || "A member"} sent ${ugx(amount)} for ${what}. Paid by ${payerLine({network: p.network, payer_phone: p.phone, payer_name: p.name, transaction_id: p.transaction})}.`);
  return {ok: true};
}

export type OrderInput = {
  requestKey: string;
  lines: {id: string; qty: number}[];
  /** The subtotal the member saw, so a price that changed meanwhile is never charged silently. */
  expected?: number;
  delivery: Partial<Delivery>;
  method: "momo" | "cod";
  pay?: {network: string; phone: string; name: string; transaction: string};
};

/** Creates a shop order. Paid by mobile money now (with the payer's details) or cash on delivery.
 * Prices always come from the server. */
export async function placeOrder(input: OrderInput): Promise<{id?: string; error?: string; changed?: boolean}> {
  const u = await member();
  const method = input.method === "cod" ? "cod" : "momo";
  let key: string, p: ReturnType<typeof readPayment> | null = null;
  try {
    key = uuid(input.requestKey);
    if (method === "momo") {
      const f = new FormData();
      f.set("network", String(input.pay?.network || ""));
      f.set("payer_phone", String(input.pay?.phone || ""));
      f.set("payer_name", String(input.pay?.name || ""));
      f.set("transaction_id", String(input.pay?.transaction || ""));
      p = readPayment(f);
    }
  } catch (e) {
    return {error: (e as Error).message};
  }
  const closed = p && await networkClosed(p.network);
  if (closed) return {error: closed};
  const {delivery, error} = readDelivery(input.delivery);
  if (!delivery) return {error};
  const s = db();
  const wanted = (Array.isArray(input.lines) ? input.lines : []).slice(0, 100).map(l => String(l?.id));
  const catalog = new Map((await s`select id, name, price, stock from ella.products where status = 'Published' and id = any(${wanted}::text[])`).map(x => [String(x.id), x]));
  const merged = new Map<string, number>();
  for (const l of Array.isArray(input.lines) ? input.lines : []) {
    const qty = Math.floor(Number(l?.qty));
    if (!catalog.has(String(l?.id)) || !(qty >= 1 && qty <= 99)) return {error: "Your bag has an item that is no longer available. Please review your bag.", changed: true};
    merged.set(String(l.id), Math.min(99, (merged.get(String(l.id)) || 0) + qty));
  }
  if (!merged.size || merged.size > 50) return {error: "Your bag is empty."};
  const ids = [...merged.keys()];
  const qtys = ids.map(id => merged.get(id)!);
  const prices = ids.map(id => Number(catalog.get(id)!.price));
  const names = ids.map(id => String(catalog.get(id)!.name));
  const short = ids.map(id => catalog.get(id)!).find(x => x.stock !== null && Number(x.stock) < merged.get(String(x.id))!);
  const subtotal = ids.reduce((sum, id, i) => sum + prices[i] * qtys[i], 0);
  // The same checkout sent twice must still find its order, even if it took the last one in stock.
  const [already] = await s`select id from ella.orders where user_id = ${u.id}::uuid and request_key = ${key}::uuid`;
  if (already) return {id: String(already.id)};
  if (short) return {error: Number(short.stock) ? `Only ${short.stock} of ${short.name} left. Please review your bag.` : `${short.name} has sold out. Please review your bag.`, changed: true};
  if (input.expected !== undefined && input.expected !== subtotal) return {error: `A price has changed. Your total is now ${ugx(subtotal)}. Please check it before you order.`, changed: true};
  const id = crypto.randomUUID();
  try {
    await s.transaction([
      s`insert into ella.orders (id, user_id, subtotal, delivery, payment_method, request_key)
        values (${id}::uuid, ${u.id}::uuid, ${subtotal}, ${JSON.stringify(delivery)}::jsonb, ${method}, ${key}::uuid)`,
      s`insert into ella.order_items (order_id, product_id, name, quantity, unit_price)
        select ${id}::uuid, x.product_id, x.name, x.quantity, x.unit_price
        from unnest(${ids}::text[], ${names}::text[], ${qtys}::int[], ${prices}::bigint[]) as x(product_id, name, quantity, unit_price)`,
      ...(p ? [s`insert into ella.payments (user_id, kind, ref_id, amount_ugx, method, network, payer_phone, payer_name, transaction_id)
        values (${u.id}::uuid, 'order', ${id}::uuid, ${subtotal}, 'momo', ${p.network}, ${p.phone}, ${p.name}, ${p.transaction})`] : []),
    ]);
  } catch (e) {
    const x = e as {code?: string; constraint?: string; message?: string};
    if (x?.code === "23505" && /ella_order_request_key/.test(String(x.constraint || x.message))) {
      // The same checkout was submitted twice: return the order that was already created.
      const existing = await s`select id from ella.orders where user_id = ${u.id}::uuid and request_key = ${key}::uuid`;
      if (existing[0]) return {id: String(existing[0].id)};
    }
    if (/OUT_OF_STOCK/.test(String(x?.message))) return {error: "Something in your bag has just sold out. Please review your bag. Nothing was ordered.", changed: true};
    const msg = paymentError(e);
    if (msg) return {error: msg};
    throw e;
  }
  revalidatePath("/customer");
  revalidatePath("/studio/orders");
  revalidatePath("/studio/payments");
  revalidatePath("/studio", "layout");
  const who = u.name || "A member";
  const where = placeLine(delivery);
  if (p) {
    await notifyAdminsOfPayment(u.id, `${who} placed order #${orderNumber(id)} and sent ${ugx(subtotal)}. Paid by ${payerLine({network: p.network, payer_phone: p.phone, payer_name: p.name, transaction_id: p.transaction})}. Deliver to ${where}.`);
  } else {
    await notifyAdmins(u.id, "New order: cash on delivery", `${who} placed order #${orderNumber(id)} for ${ugx(subtotal)}, to pay cash on delivery. Deliver to ${where}.`, "/studio/orders/" + id);
  }
  return {id};
}

/** A member cancels their own order, up to the moment Ella confirms it. */
export async function cancelOrder(f: FormData) {
  const u = await member();
  const id = uuid(f.get("order"));
  const s = db();
  const rows = await s`with o as (update ella.orders set status = 'Cancelled', updated_at = now(), updated_by = ${u.id}::uuid
      where id = ${id}::uuid and user_id = ${u.id}::uuid and status = 'Processing' returning id),
    log as (insert into ella.audit_log (actor, entity, entity_id, action, detail) select ${u.id}::uuid, 'order', id, 'cancelled by the member', '{}'::jsonb from o)
    select id, exists(select 1 from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status <> 'Rejected') as money from o`;
  for (const path of ["/customer", "/customer/orders", "/customer/orders/" + id, "/studio/orders", "/studio/orders/" + id, "/studio/payments"]) revalidatePath(path);
  revalidatePath("/studio", "layout");
  if (!rows[0]) return;
  await notifyAdmins(u.id, "Order cancelled", `${u.name || "A member"} cancelled order #${orderNumber(id)}.${rows[0].money ? " They had sent a payment: check it and arrange a refund." : ""}`, "/studio/orders/" + id);
}
