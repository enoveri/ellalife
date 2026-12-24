import Link from "next/link";
import {requireAdmin} from "@/lib/auth/admin";
import {db, date} from "@/lib/programs";
import {ugx, orderNumber, orderMoney} from "@/lib/payments";
import {cbox, cin, secondary} from "@/lib/consultations";
import {updateOrderStatus} from "./actions";
import {ShoppingBag, Banknote, Smartphone} from "lucide-react";
import {mapsLink, placeLine, type Delivery} from "@/lib/delivery";

export const dynamic = "force-dynamic";

const STATUSES = ["Processing", "Confirmed", "Dispatched", "Delivered", "Cancelled"];

export default async function Orders() {
  await requireAdmin();
  const orders = await db()`select o.id, o.user_id, o.status, o.payment_status, o.payment_method, o.subtotal, o.delivery_fee, o.delivery, o.created_at, m.display_name as member,
      coalesce((select json_agg(json_build_object('name', coalesce(i.name, p.name, i.product_id), 'qty', i.quantity, 'price', i.unit_price) order by p.name)
        from ella.order_items i left join ella.products p on p.id = i.product_id where i.order_id = o.id), '[]') as items,
      (select status from ella.payments x where x.kind = 'order' and x.ref_id = o.id order by x.created_at desc limit 1) as last_payment,
      (select coalesce(sum(x.amount_ugx), 0) from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status = 'Confirmed') as received
    from ella.orders o left join ella.profiles m on m.user_id = o.user_id
    order by (o.status in ('Delivered', 'Cancelled') and not (o.status = 'Delivered' and o.payment_status = 'Pending')
      and not (o.status = 'Cancelled' and o.payment_status <> 'Refunded' and exists(select 1 from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status <> 'Rejected'))), o.created_at desc limit 100`;
  return (
    <section className="mx-auto max-w-5xl space-y-5 p-5 py-8">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[#9D4455]">Ella Studio</p>
        <h1 className="font-display text-4xl">Shop orders</h1>
        <p className="text-sm text-[#785c58]">Mobile money orders become Confirmed when you confirm their payment in <Link className="underline" href="/studio/payments">Payments</Link>. Cash on delivery orders: record the cash when you receive it. Open an order to change anything on it; the member is notified when its status changes.</p>
      </header>
      {!orders.length && <div className={cbox}><ShoppingBag size={26} /><p>No orders yet.</p></div>}
      {orders.map(o => {
        const d = (o.delivery || {}) as Partial<Delivery>;
        const map = mapsLink(d);
        const cod = o.payment_method === "cod";
        const money = orderMoney(o as unknown as Parameters<typeof orderMoney>[0]), total = money.total;
        const act = money.refund > 0 || (o.status === "Delivered" && o.payment_status === "Pending");
        const items = o.items as {name: string; qty: number; price: number}[];
        const payment = money.refund ? "Refund due: " + ugx(money.refund) : o.payment_status === "Paid" ? "Paid" : o.payment_status === "Refunded" ? "Refunded" : o.last_payment === "Submitted" ? "Payment to confirm" : money.part ? ugx(money.due) + " left to pay" : o.status === "Cancelled" ? "Not paid" : o.status === "Delivered" ? "Delivered, payment not recorded" : o.last_payment === "Rejected" ? "Payment not received" : cod ? "Cash due on delivery" : "Unpaid";
        return (
          <article key={o.id} id={o.id} className={cbox + " scroll-mt-20"}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl"><Link href={"/studio/orders/" + o.id}>Order #{orderNumber(o.id)}</Link></h2>
              <span className="text-xs text-[#785c58]">{date(o.created_at)}</span>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-[#F6DAD5] px-3 py-1 font-semibold">{o.status}</span>
              <span className={"rounded-full px-3 py-1 font-semibold " + (payment === "Paid" ? "bg-[#E3EED9]" : "bg-[#FFF2EC]")}>
                {payment === "Payment to confirm" ? <Link className="underline" href="/studio/payments">{payment}</Link> : act ? <Link className="underline" href={"/studio/orders/" + o.id}>{payment}</Link> : payment}
              </span>
              <span className="flex items-center gap-1 rounded-full bg-[#FFF2EC] px-3 py-1 font-semibold">{cod ? <><Banknote size={14} /> Cash on delivery</> : <><Smartphone size={14} /> Mobile money</>}</span>
            </div>
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="space-y-1">
                {items.map((i, n) => <p key={n} className="flex justify-between gap-2"><span>{i.name} × {i.qty}</span><span>{ugx(i.qty * i.price)}</span></p>)}
                <p className="flex justify-between gap-2 border-t border-[#E8BAB9] pt-1 font-semibold"><span>{Number(o.delivery_fee) ? "Total with delivery" : "Subtotal"}</span><span>{ugx(total)}</span></p>
              </div>
              <div className="space-y-1">
                <p><strong>{d.name || o.member || "Ella member"}</strong>{d.method === "Pickup" ? " · Pickup" : ""} · <Link className="underline" href={"/studio/clients/" + o.user_id}>Client profile</Link></p>
                <p>{d.phone}{d.email ? " · " + d.email : ""}</p>
                <p className="whitespace-pre-wrap break-words">{placeLine(d)}</p>
                {map ? <a className="ui-link" href={map} target="_blank" rel="noreferrer">{typeof d.lat === "number" ? "Shared pin in Maps" : "Find in Maps"}</a> : null}
              </div>
            </div>
            <form action={updateOrderStatus} className="flex flex-wrap gap-2">
              <input type="hidden" name="order" value={o.id} />
              <select name="status" defaultValue={o.status} className={cin + " w-auto"} aria-label="Order status">
                {STATUSES.map(x => <option key={x}>{x}</option>)}
              </select>
              <button className={secondary}>Update status</button>
              <Link href={"/studio/orders/" + o.id} className={secondary}>Open and edit</Link>
            </form>
          </article>
        );
      })}
    </section>
  );
}
