import Link from "next/link";
import {ShoppingBag, ChevronRight} from "lucide-react";
import {db, member, date} from "@/lib/programs";
import {ugx, orderNumber, orderMoney} from "@/lib/payments";

export const dynamic = "force-dynamic";
export const metadata = {title: "My orders"};

/** Every shop order a member has placed. */
export default async function Orders() {
  const u = await member();
  const orders = await db()`select o.id, o.status, o.payment_status, o.payment_method, o.subtotal, o.delivery_fee, o.created_at,
      (select coalesce(sum(x.amount_ugx), 0) from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status = 'Confirmed') as received
    from ella.orders o where o.user_id = ${u.id}::uuid order by o.created_at desc limit 200`;
  return (
    <section className="mx-auto max-w-3xl space-y-5 p-5 py-8">
      <header className="space-y-1">
        <p className="ui-eyebrow">Shop</p>
        <h1 className="font-display text-4xl">My orders</h1>
      </header>
      <div className="ui-list">
        {orders.map(o => {
          const m = orderMoney(o as unknown as Parameters<typeof orderMoney>[0]);
          const note = o.payment_status === "Refunded" ? "refunded" : m.refund ? "refund on the way" : m.part && m.due ? ugx(m.due) + " left to pay" : m.due ? (o.payment_method === "cod" ? "cash on delivery" : "awaiting payment") : "";
          return (
            <Link key={o.id} href={"/customer/orders/" + o.id} className="ui-row">
              <span className="ui-icon"><ShoppingBag size={19} /></span>
              <span className="min-w-0 flex-1">
                <strong className="block text-[15px] font-semibold">#{orderNumber(String(o.id))} · {o.status}</strong>
                <small className="block text-[13px] text-[#785c58]">{date(o.created_at)}{note ? " · " + note : ""}</small>
              </span>
              <strong className="text-[14px] tabular-nums">{ugx(m.total)}</strong>
              <ChevronRight size={17} className="text-[#A08A85]" />
            </Link>
          );
        })}
        {!orders.length && <Link href="/shop" className="ui-row"><span className="ui-icon"><ShoppingBag size={19} /></span><span className="flex-1 text-[15px]">No orders yet · <span className="font-semibold text-[#9D4455]">Browse the shop</span></span></Link>}
      </div>
    </section>
  );
}
