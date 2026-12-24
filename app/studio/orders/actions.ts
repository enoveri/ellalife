"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {requireAdmin} from "@/lib/auth/admin";
import {db, uuid, field} from "@/lib/programs";
import {audit, notifyMember} from "@/lib/payment-admin";
import {orderMoney, orderNumber, ugx} from "@/lib/payments";

const STATUSES = ["Processing", "Confirmed", "Dispatched", "Delivered", "Cancelled"];
const PAYMENT = ["Pending", "Paid", "Refunded"];
const MESSAGES: Record<string, string> = {
  Confirmed: "Your order is confirmed.",
  Dispatched: "Your order is on its way.",
  Delivered: "Your order has been delivered. Enjoy!",
};

function refresh(id: string) {
  revalidatePath("/studio/orders");
  revalidatePath("/studio/orders/" + id);
  revalidatePath("/studio", "layout");
  revalidatePath("/customer/orders/" + id);
  revalidatePath("/customer");
}

async function tellMember(user: string, id: string, status: string) {
  if (status === "Processing") return;
  if (status === "Cancelled") {
    const [m] = await db()`select coalesce(sum(amount_ugx) filter (where status = 'Confirmed'), 0) as received, count(*) filter (where status = 'Submitted')::int as waiting
      from ella.payments where kind = 'order' and ref_id = ${id}::uuid`;
    const money = Number(m.received) ? ` Ella will arrange your refund of ${ugx(m.received)}.` : m.waiting ? " Ella will check the payment you sent and refund it." : " Contact Ella if you have questions.";
    return notifyMember(user, "Order cancelled", "Your order was cancelled." + money, "/customer/orders/" + id);
  }
  await notifyMember(user, "Order " + status.toLowerCase(), MESSAGES[status] || "Your order was updated.", "/customer/orders/" + id);
}

/** Quick status change from the orders list. */
export async function updateOrderStatus(f: FormData) {
  const admin = await requireAdmin();
  const id = uuid(f.get("order"));
  const status = String(f.get("status"));
  if (!STATUSES.includes(status)) throw Error("Unknown status");
  const s = db();
  const before = (await s`select status, user_id from ella.orders where id = ${id}::uuid`)[0];
  if (!before || before.status === status) return;
  await s.transaction([
    s`update ella.orders set status = ${status}, updated_at = now(), updated_by = ${admin.id}::uuid where id = ${id}::uuid`,
    audit(s, admin.id, "order", id, "status", {status: {from: before.status, to: status}}),
  ]);
  refresh(id);
  await tellMember(before.user_id, id, status);
}

/** Ella has sent the money back for a cancelled order. */
export async function markRefunded(f: FormData) {
  const admin = await requireAdmin();
  const id = uuid(f.get("order"));
  const s = db();
  const [o] = await s`select o.*, (select coalesce(sum(x.amount_ugx), 0) from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status = 'Confirmed') as received
    from ella.orders o where o.id = ${id}::uuid`;
  const refund = o ? orderMoney(o as Parameters<typeof orderMoney>[0]).refund : 0;
  if (refund) {
    await s.transaction([
      s`update ella.orders set payment_status = 'Refunded', updated_at = now(), updated_by = ${admin.id}::uuid where id = ${id}::uuid`,
      audit(s, admin.id, "order", id, "refunded", {amount: refund}),
    ]);
    refresh(id);
    await notifyMember(o.user_id, "Refund sent", `Ella has refunded ${ugx(refund)} for order #${orderNumber(id)}.`, "/customer/orders/" + id);
  }
  redirect(`/studio/orders/${id}?saved=1`);
}

const text = (f: FormData, k: string, n: number) => field(f, k, n).replace(/[ \t]+/g, " ");
const num = (v: FormDataEntryValue | null) => Math.round(Number(String(v ?? "").replace(/[ ,]/g, "")));

/** Reads "0.3476, 32.5825" or a Google Maps link and returns the coordinates, or null. */
function readPin(raw: string): {lat: number; lng: number} | null | "bad" {
  if (!raw.trim()) return null;
  const m = raw.match(/(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!m) return "bad";
  const lat = Number(m[1]), lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? {lat: +lat.toFixed(6), lng: +lng.toFixed(6)} : "bad";
}

/**
 * Ella edits anything on an order: status, how and whether it's paid, the delivery
 * fee, where it goes, and the items. The member is told when the status changes.
 */
export async function saveOrder(f: FormData) {
  const admin = await requireAdmin();
  const id = uuid(f.get("order"));
  function go(error?: string): never {
    redirect(`/studio/orders/${id}?${error ? "error=" + encodeURIComponent(error) : "saved=1"}`);
  }
  const s = db();
  const [o] = await s`select * from ella.orders where id = ${id}::uuid`;
  if (!o) redirect("/studio/orders");
  const items = await s`select product_id, quantity, unit_price from ella.order_items where order_id = ${id}::uuid`;

  const status = String(f.get("status"));
  let paymentStatus = String(f.get("payment_status"));
  const method = f.get("payment_method") === "cod" ? "cod" : "momo";
  const fee = num(f.get("delivery_fee") || "0");
  if (!STATUSES.includes(status) || !PAYMENT.includes(paymentStatus)) go("Choose a status.");
  if (!(fee >= 0 && fee <= 100_000_000)) go("Enter a delivery fee in UGX, or 0.");
  const pin = readPin(field(f, "pin", 200));
  if (pin === "bad") go("The map pin should look like 0.3476, 32.5825 or be a Google Maps link with coordinates.");
  const old = (o.delivery || {}) as Record<string, unknown>;
  const delivery = {
    ...old,
    name: text(f, "name", 120), phone: text(f, "phone", 30), email: text(f, "email", 200),
    town: text(f, "town", 120), area: text(f, "area", 120), address: text(f, "address", 300), notes: field(f, "notes", 500),
    lat: pin ? pin.lat : null, lng: pin ? pin.lng : null,
  };

  // Items: a quantity of 0 removes the line. Prices are in UGX.
  const lines = items.map(i => {
    const qty = num(f.get("qty:" + i.product_id));
    const price = num(f.get("price:" + i.product_id));
    return {id: String(i.product_id), qty, price, before: {qty: Number(i.quantity), price: Number(i.unit_price)}};
  });
  if (lines.some(l => !(l.qty >= 0 && l.qty <= 999) || !(l.price >= 0 && l.price <= 100_000_000))) go("Check the item quantities and prices.");
  const kept = lines.filter(l => l.qty > 0);
  if (!kept.length) go("An order needs at least one item. To drop the whole order, set its status to Cancelled.");
  const subtotal = kept.reduce((n, l) => n + l.qty * l.price, 0);

  // Keep "Paid" honest: a higher total leaves a balance to pay, a lower one can settle the order.
  const total = subtotal + fee, oldTotal = Number(o.subtotal) + Number(o.delivery_fee);
  const [money] = await s`select coalesce(sum(amount_ugx) filter (where status = 'Confirmed'), 0) as received, (array_agg(id) filter (where status = 'Submitted'))[1] as waiting
    from ella.payments where kind = 'order' and ref_id = ${id}::uuid`;
  const received = Number(money.received);
  const nowPaid = paymentStatus === "Paid" && o.payment_status !== "Paid";
  if (paymentStatus === o.payment_status && received > 0) {
    if (paymentStatus === "Paid" && total > oldTotal && received < total) paymentStatus = "Pending";
    else if (paymentStatus === "Pending" && total < oldTotal && received >= total) paymentStatus = "Paid";
  }

  const changed: Record<string, unknown> = {};
  const diff = (k: string, from: unknown, to: unknown) => { if (JSON.stringify(from ?? "") !== JSON.stringify(to ?? "")) changed[k] = {from: from ?? null, to}; };
  diff("status", o.status, status);
  diff("payment_status", o.payment_status, paymentStatus);
  diff("payment_method", o.payment_method, method);
  diff("delivery_fee", Number(o.delivery_fee), fee);
  diff("subtotal", Number(o.subtotal), subtotal);
  for (const k of ["name", "phone", "email", "town", "area", "address", "notes", "lat", "lng"] as const) diff("delivery." + k, old[k], delivery[k]);
  for (const l of lines) if (l.qty !== l.before.qty || l.price !== l.before.price) changed["item." + l.id] = {from: l.before, to: {qty: l.qty, price: l.price}};
  const note = field(f, "admin_note", 2000);
  diff("note", o.admin_note, note);
  if (!Object.keys(changed).length) go();

  const ids = lines.map(l => l.id), qtys = lines.map(l => l.qty), prices = lines.map(l => l.price);
  await s.transaction([
    s`update ella.order_items i set quantity = x.qty, unit_price = x.price
      from unnest(${ids}::text[], ${qtys}::int[], ${prices}::bigint[]) as x(id, qty, price)
      where i.order_id = ${id}::uuid and i.product_id = x.id and x.qty > 0`,
    s`delete from ella.order_items i using unnest(${ids}::text[], ${qtys}::int[]) as x(id, qty)
      where i.order_id = ${id}::uuid and i.product_id = x.id and x.qty = 0`,
    s`update ella.orders set status = ${status}, payment_status = ${paymentStatus}, payment_method = ${method},
        delivery_fee = ${fee}, subtotal = ${subtotal}, delivery = ${JSON.stringify(delivery)}::jsonb, admin_note = ${note},
        updated_at = now(), updated_by = ${admin.id}::uuid
      where id = ${id}::uuid`,
    // Marking an order paid is also kept as a payment, so the totals always match.
    ...(nowPaid && !received && money.waiting ? [
      s`update ella.payments set status = 'Confirmed', reviewed_at = now(), reviewed_by = ${admin.id}::uuid where id = ${money.waiting}::uuid and status = 'Submitted'`,
      audit(s, admin.id, "payment", money.waiting, "confirmed with the order", {}),
    ] : nowPaid && !received && total > 0 ? [
      s`insert into ella.payments (user_id, kind, ref_id, amount_ugx, method, payer_name, payer_phone, status, review_note, reviewed_at, reviewed_by, recorded_by)
        values (${o.user_id}::uuid, 'order', ${id}::uuid, ${total}, ${method === "cod" ? "cash" : "other"}, ${delivery.name}, ${delivery.phone || null}, 'Confirmed', 'Marked paid on the order', now(), ${admin.id}::uuid, ${admin.id}::uuid)`,
    ] : []),
    audit(s, admin.id, "order", id, "edited", changed),
  ]);
  refresh(id);
  revalidatePath("/studio/payments");
  if (status !== o.status) await tellMember(o.user_id, id, status);
  if (total !== oldTotal && paymentStatus === "Pending" && status !== "Cancelled") {
    const m = orderMoney({status, payment_status: paymentStatus, subtotal, delivery_fee: fee, received});
    await notifyMember(o.user_id, "Your order total changed", `Order #${orderNumber(id)} now comes to ${ugx(total)}${fee ? `, including ${ugx(fee)} for delivery` : ""}.${m.part ? ` You have paid ${ugx(received)}, so ${ugx(m.due)} is left to pay.` : ""}`, "/customer/orders/" + id);
  }
  if (paymentStatus === "Paid" && o.payment_status !== "Paid") await notifyMember(o.user_id, "Payment received", "Ella marked your order as paid. Thank you!", "/customer/orders/" + id);
  go();
}
