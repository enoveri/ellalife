import {notFound} from "next/navigation";
import {Banknote, MapPin} from "lucide-react";
import {db, member, uuid, date} from "@/lib/programs";
import {ugx, orderNumber} from "@/lib/payments";
import {mapsLink, placeLine, type Delivery} from "@/lib/delivery";
import {cbox} from "@/lib/consultations";
import {PaymentPanel} from "@/components/payment-panel";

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
  const d = (o.delivery || {}) as Partial<Delivery>;
  const step = STEPS.indexOf(o.status);
  const fee = Number(o.delivery_fee || 0);
  const total = Number(o.subtotal) + fee;
  const paid = o.payment_status === "Paid";
  const map = mapsLink(d);
  return (
    <section className="mx-auto max-w-3xl space-y-5 p-5 py-8">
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
          {o.payment_method === "cod" && !paid ? (
            <>
              <p className="flex items-start gap-2 rounded-xl bg-[#FFF2EC] p-3 text-sm">
                <Banknote size={18} className="mt-0.5 shrink-0" aria-hidden />
                <span><strong>Cash on delivery.</strong> Please have {ugx(total)} ready when your order arrives{fee ? "" : ", plus any delivery cost Ella agrees with you"}.</span>
              </p>
              <details className="dash-add">
                <summary>Prefer to pay by mobile money now?</summary>
                <div className="pt-3">
                  <PaymentPanel kind="order" refId={id} userId={u.id} amount={total} label="Submit payment" paid={false} />
                </div>
              </details>
            </>
          ) : (
            <PaymentPanel kind="order" refId={id} userId={u.id} amount={total} label="Submit payment" paid={paid} />
          )}
        </div>
      )}

      <div className={cbox}>
        <h2 className="font-display text-2xl">Items</h2>
        {items.map((i, n) => (
          <p key={n} className="flex justify-between gap-3 text-sm"><span>{i.name} × {i.quantity}</span><strong className="shrink-0">{ugx(Number(i.unit_price) * Number(i.quantity))}</strong></p>
        ))}
        <p className="flex justify-between border-t border-[#E8BAB9] pt-3 text-sm"><span>Subtotal</span><span>{ugx(o.subtotal)}</span></p>
        {fee ? <p className="flex justify-between text-sm"><span>Delivery</span><span>{ugx(fee)}</span></p> : null}
        <p className="flex justify-between font-bold"><span>Total</span><span>{ugx(total)}</span></p>
        {!fee && <p className="text-xs text-[#785c58]">Any delivery cost is agreed with Ella when arranging delivery.</p>}
      </div>

      <div className={cbox}>
        <h2 className="flex items-center gap-2 font-display text-2xl"><MapPin size={20} aria-hidden /> {d.method === "Pickup" ? "Pickup" : "Delivery"}</h2>
        <div className="space-y-1 text-sm">
          <p>{d.name}{d.phone ? " · " + d.phone : ""}{d.email ? " · " + d.email : ""}</p>
          <p>{placeLine(d)}</p>
          {d.notes ? <p className="text-[#785c58]">{d.notes}</p> : null}
          {map ? <p><a className="ui-link" href={map} target="_blank" rel="noreferrer">{typeof d.lat === "number" ? "Your shared location on the map" : "Find on the map"}</a></p> : null}
        </div>
        <p className="text-xs text-[#785c58]">Need to change the address? Message Ella and she'll update it.</p>
      </div>
    </section>
  );
}
