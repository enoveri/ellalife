import Link from "next/link";
import {notFound} from "next/navigation";
import {db, member, uuid, date} from "@/lib/programs";
import {ugx, orderNumber} from "@/lib/payments";
import {cbox} from "@/lib/consultations";
import {PaymentPanel} from "@/components/payment-panel";
import {ArrowLeft} from "lucide-react";

export const dynamic = "force-dynamic";

const STEPS = ["Processing", "Confirmed", "Dispatched", "Delivered"];

export default async function Order({params}: {params: Promise<{id: string}>}) {
  const u = await member();
  let id: string;
  try { id = uuid((await params).id); } catch { notFound(); }
  const s = db();
  const o = (await s`select * from ella.orders where id = ${id}::uuid and user_id = ${u.id}::uuid`)[0];
  if (!o) notFound();
  const items = await s`select coalesce(p.name, i.product_id) as name, i.quantity, i.unit_price
    from ella.order_items i left join ella.products p on p.id = i.product_id where i.order_id = ${id}::uuid order by p.name`;
  const d = (o.delivery || {}) as Record<string, string>;
  const step = STEPS.indexOf(o.status);
  return (
    <section className="mx-auto max-w-3xl space-y-5 p-5 py-8">
      <Link href="/customer" className="flex items-center gap-2 text-sm underline"><ArrowLeft size={16} /> My Ella</Link>
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[#9D4455]">Shop order · {date(o.created_at)}</p>
        <h1 className="font-display text-4xl">Order #{orderNumber(id)}</h1>
      </header>

      {o.status === "Cancelled" ? (
        <p className="rounded-2xl border border-[#9D4455] p-4 text-sm">This order was cancelled. Contact Ella if you have questions.</p>
      ) : (
        <ol className="grid grid-cols-4 gap-2 text-center text-xs sm:text-sm">
          {STEPS.map((x, i) => <li key={x} className={"border-b-2 py-2 " + (i <= step ? "border-[#9D4455] font-bold text-[#9D4455]" : "border-[#E8BAB9]")}>{x}</li>)}
        </ol>
      )}

      {o.status !== "Cancelled" && (
        <div className={cbox}>
          <h2 className="font-display text-2xl">Payment</h2>
          <PaymentPanel kind="order" refId={id} userId={u.id} amount={Number(o.subtotal)} label="Submit payment" />
        </div>
      )}

      <div className={cbox}>
        <h2 className="font-display text-2xl">Items</h2>
        {items.map((i, n) => (
          <p key={n} className="flex justify-between gap-3 text-sm"><span>{i.name} × {i.quantity}</span><strong className="shrink-0">{ugx(Number(i.unit_price) * Number(i.quantity))}</strong></p>
        ))}
        <p className="flex justify-between border-t border-[#E8BAB9] pt-3 font-bold"><span>Subtotal</span><span>{ugx(o.subtotal)}</span></p>
        <p className="text-xs text-[#785c58]">Any delivery cost is agreed with Ella when arranging delivery.</p>
      </div>

      <div className={cbox}>
        <h2 className="font-display text-2xl">{d.method === "Pickup" ? "Pickup" : "Delivery"}</h2>
        <p className="text-sm">{d.name}<br />{d.phone}{d.email ? " · " + d.email : ""}<br />{[d.town, d.address].filter(Boolean).join(" · ")}</p>
      </div>
    </section>
  );
}
