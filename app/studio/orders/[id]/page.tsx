import Link from "next/link";
import {notFound} from "next/navigation";
import {Banknote, History, MapPin, Package, PencilLine, Smartphone, Wallet} from "lucide-react";
import {requireAdmin} from "@/lib/auth/admin";
import {db, uuid, date} from "@/lib/programs";
import {ugx, orderNumber, orderMoney, payerLine} from "@/lib/payments";
import {mapsLink, placeLine, type Delivery} from "@/lib/delivery";
import {cbox, cin, primary, secondary} from "@/lib/consultations";
import {saveOrder, markRefunded} from "../actions";
import {recordPayment} from "../../payments/actions";
import {StudioFlash} from "@/components/studio-flash";
import {AuditList} from "@/components/audit-list";
import {ManualPaymentFields} from "@/components/manual-payment-fields";
import {PaymentEditor} from "@/components/payment-editor";

export const dynamic = "force-dynamic";

const STATUSES = ["Processing", "Confirmed", "Dispatched", "Delivered", "Cancelled"];
const h2 = "flex items-center gap-2 font-display text-2xl";

export default async function StudioOrder({params, searchParams}: {params: Promise<{id: string}>; searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin();
  let id: string;
  try { id = uuid((await params).id); } catch { notFound(); }
  const q = await searchParams;
  const s = db();
  const [o] = await s`select o.*, m.display_name as member, m.phone as member_phone from ella.orders o
    left join ella.profiles m on m.user_id = o.user_id where o.id = ${id}::uuid`;
  if (!o) notFound();
  const [items, payments] = await Promise.all([
    s`select i.product_id, coalesce(i.name, p.name, i.product_id) as name, i.quantity, i.unit_price
      from ella.order_items i left join ella.products p on p.id = i.product_id where i.order_id = ${id}::uuid order by p.name`,
    s`select x.*, r.display_name as reviewer from ella.payments x left join ella.profiles r on r.user_id = coalesce(x.recorded_by, x.reviewed_by)
      where x.kind = 'order' and x.ref_id = ${id}::uuid order by x.created_at desc`,
  ]);
  const d = (o.delivery || {}) as Partial<Delivery>;
  const fee = Number(o.delivery_fee || 0);
  const received = payments.filter(p => p.status === "Confirmed").reduce((n, p) => n + Number(p.amount_ugx), 0);
  const money = orderMoney({...(o as {status: string; payment_status: string; subtotal: unknown; delivery_fee: unknown}), received}), total = money.total;
  const waiting = payments.find(p => p.status === "Submitted");
  const map = mapsLink(d);
  const cod = o.payment_method === "cod";
  const pin = typeof d.lat === "number" && typeof d.lng === "number" ? `${d.lat}, ${d.lng}` : "";
  const back = "/studio/orders/" + id;

  return (
    <section className="mx-auto max-w-5xl space-y-5 p-5 py-8">
      <Link href="/studio/orders" className="ui-link">‹ All orders</Link>
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[#9D4455]">Shop order · {date(o.created_at)}</p>
        <h1 className="font-display text-4xl">Order #{orderNumber(id)}</h1>
        <div className="flex flex-wrap gap-2 pt-1 text-sm">
          <span className="rounded-full bg-[#F6DAD5] px-3 py-1 font-semibold">{o.status}</span>
          <span className={"rounded-full px-3 py-1 font-semibold " + (o.payment_status === "Paid" ? "bg-[#E3EED9]" : "bg-[#FFF2EC]")}>{money.refund ? "Refund due" : money.part && money.due ? `${ugx(money.due)} left to pay` : o.payment_status === "Pending" ? "Unpaid" : o.payment_status}</span>
          <span className="flex items-center gap-1 rounded-full bg-[#FFF2EC] px-3 py-1 font-semibold">{cod ? <><Banknote size={14} /> Cash on delivery</> : <><Smartphone size={14} /> Mobile money</>}</span>
          <span className="rounded-full bg-[#FFF2EC] px-3 py-1 font-semibold">{ugx(total)}</span>
        </div>
      </header>
      <StudioFlash error={q.error} saved={q.saved} />
      {money.refund > 0 && (
        <form action={markRefunded} className="space-y-3 rounded-2xl border border-[#9D4455] bg-white p-4 text-sm">
          <input type="hidden" name="order" value={id} />
          <p><strong>Refund due: {ugx(money.refund)}.</strong> This order was cancelled after the member paid. Send the money back, then mark it here and they will be told.</p>
          <button className={secondary}>I have refunded {ugx(money.refund)}</button>
        </form>
      )}
      {waiting && o.status === "Cancelled" && <p role="status" className="rounded-2xl border border-[#9D4455] bg-white p-4 text-sm"><strong>A payment of {ugx(waiting.amount_ugx)} is waiting.</strong> The order is cancelled, so check it in <Link className="underline" href="/studio/payments">Payments</Link>. If the money arrived, confirm it and then refund it here.</p>}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-5">
          <div className={cbox}>
            <h2 className={h2}><MapPin size={22} /> Deliver to</h2>
            <div className="space-y-1 text-sm">
              <p><strong>{d.name || o.member || "Ella member"}</strong>{d.phone ? <> · <a className="underline" href={"tel:" + d.phone.replace(/[^+\d]/g, "")}>{d.phone}</a></> : null}{d.email ? " · " + d.email : ""}</p>
              <p>{placeLine(d) || "No address given"}</p>
              {d.notes ? <p className="whitespace-pre-wrap text-[#785c58]">{d.notes}</p> : null}
              <p className="flex flex-wrap gap-3 pt-1">
                {map ? <a className="ui-link" href={map} target="_blank" rel="noreferrer">{pin ? "Open the shared pin in Maps" : "Search the address in Maps"}</a> : null}
                <Link className="ui-link" href={"/studio/clients/" + o.user_id}>Client profile</Link>
              </p>
            </div>
          </div>

          <form action={saveOrder} className={cbox}>
            <input type="hidden" name="order" value={id} />
            <h2 className={h2}><PencilLine size={22} /> Edit order</h2>
            <p className="text-sm text-[#785c58]">Change anything here. The member is notified when the status or the amount to pay changes, and every change is kept in the history below.</p>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">Order status
                <select name="status" defaultValue={o.status} className={cin}>{STATUSES.map(x => <option key={x}>{x}</option>)}</select>
              </label>
              <label className="block text-sm">Payment
                <select name="payment_status" defaultValue={o.payment_status} className={cin}>
                  <option value="Pending">Unpaid</option><option value="Paid">Paid</option><option value="Refunded">Refunded</option>
                </select>
              </label>
              <label className="block text-sm">Pays by
                <select name="payment_method" defaultValue={o.payment_method} className={cin}>
                  <option value="momo">Mobile money</option><option value="cod">Cash on delivery</option>
                </select>
              </label>
              <label className="block text-sm">Delivery fee (UGX)
                <input name="delivery_fee" inputMode="numeric" defaultValue={String(fee)} className={cin} />
              </label>
            </div>

            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Items <span className="font-normal text-[#785c58]">(set a quantity to 0 to remove it)</span></legend>
              {items.map(i => (
                <div key={i.product_id} className="grid grid-cols-[minmax(0,1fr)_5rem_7.5rem] items-end gap-2 text-sm">
                  <span className="pb-3">{i.name}</span>
                  <label className="block text-xs">Qty<input name={"qty:" + i.product_id} inputMode="numeric" defaultValue={String(i.quantity)} className={cin} /></label>
                  <label className="block text-xs">Price each<input name={"price:" + i.product_id} inputMode="numeric" defaultValue={String(i.unit_price)} className={cin} /></label>
                </div>
              ))}
            </fieldset>

            <fieldset className="grid gap-3 sm:grid-cols-2">
              <legend className="mb-1 text-sm font-semibold">Delivery details</legend>
              <label className="block text-sm">Receiver<input name="name" defaultValue={d.name || ""} className={cin} /></label>
              <label className="block text-sm">Phone<input name="phone" type="tel" defaultValue={d.phone || ""} className={cin} /></label>
              <label className="block text-sm">District or town<input name="town" defaultValue={d.town || ""} className={cin} /></label>
              <label className="block text-sm">Area<input name="area" defaultValue={d.area || ""} className={cin} /></label>
              <label className="block text-sm sm:col-span-2">Street or landmark<input name="address" defaultValue={d.address || ""} className={cin} /></label>
              <label className="block text-sm sm:col-span-2">Directions<textarea name="notes" maxLength={500} rows={2} defaultValue={d.notes || ""} className={cin} /></label>
              <label className="block text-sm">Map pin (lat, lng or a Maps link)<input name="pin" defaultValue={pin} placeholder="0.3476, 32.5825" className={cin} /></label>
              <label className="block text-sm">Email<input name="email" type="email" defaultValue={d.email || ""} className={cin} /></label>
            </fieldset>

            <label className="block text-sm">Private note (only admins see this)
              <textarea name="admin_note" maxLength={2000} rows={2} defaultValue={o.admin_note || ""} className={cin} placeholder="e.g. Rider Moses, agreed 5,000 delivery" />
            </label>
            <button className={primary + " w-full"}>Save changes</button>
          </form>
        </div>

        <aside className="min-w-0 space-y-5">
          <div className={cbox}>
            <h2 className={h2}><Package size={22} /> Summary</h2>
            {items.map(i => <p key={i.product_id} className="flex justify-between gap-2 text-sm"><span>{i.name} × {i.quantity}</span><span>{ugx(Number(i.quantity) * Number(i.unit_price))}</span></p>)}
            <p className="flex justify-between border-t border-[#E8BAB9] pt-2 text-sm"><span>Subtotal</span><span>{ugx(o.subtotal)}</span></p>
            <p className="flex justify-between text-sm"><span>Delivery</span><span>{fee ? ugx(fee) : "not set"}</span></p>
            <p className="flex justify-between font-bold"><span>Total</span><span>{ugx(total)}</span></p>
            {received > 0 && <p className="flex justify-between text-sm"><span>Received</span><span>{ugx(received)}</span></p>}
            {money.part && money.due > 0 && <p className="flex justify-between text-sm font-bold text-[#9D4455]"><span>Left to pay</span><span>{ugx(money.due)}</span></p>}
          </div>

          <div className={cbox}>
            <h2 className={h2}><Wallet size={22} /> Payments</h2>
            {!payments.length && <p className="text-sm text-[#785c58]">{cod ? "Cash on delivery: record the cash when you receive it." : "No payment submitted yet."}</p>}
            {payments.map(p => (
              <div key={p.id} className="space-y-1 border-t border-[#E8BAB9] pt-2 text-sm">
                <p><strong>{p.status}</strong> · {ugx(p.amount_ugx)}</p>
                <p className="text-xs text-[#785c58]">{payerLine(p)} · {date(p.created_at)}{p.recorded_by ? " · recorded by " + (p.reviewer || "an admin") : p.reviewer ? " · reviewed by " + p.reviewer : ""}</p>
                <PaymentEditor p={p as Parameters<typeof PaymentEditor>[0]["p"]} back={back} />
              </div>
            ))}
            <details className="dash-add" open={cod && o.payment_status !== "Paid" && o.status === "Delivered"}>
              <summary>{o.payment_status === "Paid" ? "Record another payment" : "Record a payment you received"}</summary>
              <form action={recordPayment} className="space-y-3 pt-2">
                <input type="hidden" name="for" value={"order:" + id} />
                <input type="hidden" name="back" value={back} />
                <ManualPaymentFields d={{method: cod ? "cash" : "momo", network: cod ? null : payments.find(p => p.network)?.network, payer_name: d.name, payer_phone: d.phone}} amountHint={String(money.due || total)} />
                {waiting && <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="separate" className="mt-1" /> This is a different payment from the {ugx(waiting.amount_ugx)} waiting to be confirmed</label>}
                <p className="text-xs text-[#785c58]">Leave the amount blank to use {money.part ? "what is left" : "the order total"} ({ugx(money.due || total)}). The order is marked paid once the full total is in.</p>
                <button className={secondary + " w-full"}>Record payment</button>
              </form>
            </details>
          </div>

          <div className={cbox}>
            <h2 className={h2}><History size={22} /> History</h2>
            <AuditList entity="order" id={id} />
          </div>
        </aside>
      </div>
    </section>
  );
}
