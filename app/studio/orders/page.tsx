import Link from "next/link";
import {requireAdmin} from "@/lib/auth/admin";
import {db, date} from "@/lib/programs";
import {ugx, orderNumber} from "@/lib/payments";
import {cbox, cin, secondary} from "@/lib/consultations";
import {updateOrderStatus} from "./actions";
import {ShoppingBag} from "lucide-react";

export const dynamic = "force-dynamic";

const STATUSES = ["Processing", "Confirmed", "Dispatched", "Delivered", "Cancelled"];

export default async function Orders() {
  await requireAdmin();
  const orders = await db()`select o.id, o.user_id, o.status, o.payment_status, o.subtotal, o.delivery, o.created_at, m.display_name as member,
      coalesce((select json_agg(json_build_object('name', coalesce(p.name, i.product_id), 'qty', i.quantity, 'price', i.unit_price) order by p.name)
        from ella.order_items i left join ella.products p on p.id = i.product_id where i.order_id = o.id), '[]') as items,
      (select status from ella.payments x where x.kind = 'order' and x.ref_id = o.id order by x.created_at desc limit 1) as last_payment
    from ella.orders o left join ella.profiles m on m.user_id = o.user_id
    order by (o.status in ('Delivered', 'Cancelled')), o.created_at desc limit 100`;
  return (
    <section className="mx-auto max-w-5xl space-y-5 p-5 py-8">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[#9D4455]">Ella Studio</p>
        <h1 className="font-display text-4xl">Shop orders</h1>
        <p className="text-sm text-[#785c58]">Orders become Confirmed when you confirm their payment in <Link className="underline" href="/studio/payments">Payments</Link>. Update the status as you deliver; the member is notified.</p>
      </header>
      {!orders.length && <div className={cbox}><ShoppingBag size={26} /><p>No orders yet.</p></div>}
      {orders.map(o => {
        const d = (o.delivery || {}) as Record<string, string>;
        const items = o.items as {name: string; qty: number; price: number}[];
        const payment = o.payment_status === "Paid" ? "Paid" : o.last_payment === "Submitted" ? "Payment to confirm" : o.last_payment === "Rejected" ? "Payment not received" : "Unpaid";
        return (
          <article key={o.id} id={o.id} className={cbox + " scroll-mt-20"}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl">Order #{orderNumber(o.id)}</h2>
              <span className="text-xs text-[#785c58]">{date(o.created_at)}</span>
            </div>
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="rounded-full bg-[#F6DAD5] px-3 py-1 font-semibold">{o.status}</span>
              <span className={"rounded-full px-3 py-1 font-semibold " + (payment === "Paid" ? "bg-[#E3EED9]" : "bg-[#FFF2EC]")}>
                {payment === "Payment to confirm" ? <Link className="underline" href="/studio/payments">{payment}</Link> : payment}
              </span>
            </div>
            <div className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="space-y-1">
                {items.map((i, n) => <p key={n} className="flex justify-between gap-2"><span>{i.name} × {i.qty}</span><span>{ugx(i.qty * i.price)}</span></p>)}
                <p className="flex justify-between gap-2 border-t border-[#E8BAB9] pt-1 font-semibold"><span>Subtotal</span><span>{ugx(o.subtotal)}</span></p>
              </div>
              <div className="space-y-1">
                <p><strong>{d.name || o.member || "Ella member"}</strong> · {d.method || "Delivery"} · <Link className="underline" href={"/studio/clients/" + o.user_id}>Client profile</Link></p>
                <p>{d.phone}{d.email ? " · " + d.email : ""}</p>
                <p className="whitespace-pre-wrap break-words">{[d.town, d.address].filter(Boolean).join(" · ")}</p>
              </div>
            </div>
            <form action={updateOrderStatus} className="flex flex-wrap gap-2">
              <input type="hidden" name="order" value={o.id} />
              <select name="status" defaultValue={o.status} className={cin + " w-auto"} aria-label="Order status">
                {STATUSES.map(x => <option key={x}>{x}</option>)}
              </select>
              <button className={secondary}>Update status</button>
            </form>
          </article>
        );
      })}
    </section>
  );
}
