import {SafeForm} from "@/components/safe-form";
import Link from "next/link";
import {requireAdmin} from "@/lib/auth/admin";
import {db, date} from "@/lib/programs";
import {paymentSettings, ugx, orderNumber, payerLine} from "@/lib/payments";
import {StudioFlash} from "@/components/studio-flash";
import {PaymentEditor} from "@/components/payment-editor";
import {cbox, cin, primary, secondary} from "@/lib/consultations";
import {confirmPayment, rejectPayment, savePaymentSettings} from "./actions";
import {Wallet, Smartphone, History} from "lucide-react";

export const dynamic = "force-dynamic";

type Row = {
  id: string; user_id: string; kind: string; ref_id: string; amount_ugx: string; method: string; network: string | null; payer_phone: string | null; payer_name: string; transaction_id: string | null; recorded_by: string | null;
  status: string; review_note: string; created_at: string; reviewed_at: string | null; member: string | null; member_phone: string | null;
  program: string | null; goal: string | null; reviewer: string | null; order_status: string | null;
};

function what(r: Row) {
  if (r.kind === "program") return {text: "Program: " + (r.program || "removed"), href: "/studio/programs/" + r.ref_id};
  if (r.kind === "consultation") return {text: "Consultation: " + (r.goal || "removed"), href: "/studio/consultations/" + r.ref_id};
  return {text: "Shop order #" + orderNumber(r.ref_id), href: "/studio/orders/" + r.ref_id};
}

export default async function Payments({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requireAdmin();
  const q = await searchParams;
  const s = db();
  const cols = s`select p.*, m.display_name as member, m.phone as member_phone, pr.title as program,
      c.goal_title as goal, rv.display_name as reviewer, o.status as order_status
    from ella.payments p
    left join ella.profiles m on m.user_id = p.user_id
    left join ella.programs pr on p.kind = 'program' and pr.id = p.ref_id
    left join ella.goal_consultations c on p.kind = 'consultation' and c.id = p.ref_id
    left join ella.orders o on p.kind = 'order' and o.id = p.ref_id
    left join ella.profiles rv on rv.user_id = coalesce(p.recorded_by, p.reviewed_by)`;
  const [open, done, settings] = await Promise.all([
    s`${cols} where p.status = 'Submitted' order by p.created_at limit 200`,
    s`${cols} where p.status <> 'Submitted' order by p.reviewed_at desc nulls last limit 40`,
    paymentSettings(),
  ]);
  const ready = !!(settings.mtn_number || settings.airtel_number);
  return (
    <section className="mx-auto max-w-5xl space-y-5 p-5 py-8">
      <header className="space-y-1">
        <p className="text-xs uppercase tracking-widest text-[#9D4455]">Ella Studio</p>
        <h1 className="font-display text-4xl">Payments</h1>
        <p className="text-sm text-[#785c58]">Members pay by mobile money and tell you the number and name they paid from, plus the transaction ID if they have it. Check each one on your phone, then confirm it here. Confirming unlocks the program, marks the consultation paid, or confirms the order. You can correct or override any payment, and record cash you received from a client's profile or an order.</p>
      </header>
      <StudioFlash error={q.error} saved={q.saved} />

      {!ready && (
        <p role="alert" className="rounded-2xl border border-[#9D4455] bg-white p-4 text-sm">
          <strong>Add your mobile money number below.</strong> Members can't pay until at least one number is set.
        </p>
      )}

      <div className={cbox}>
        <h2 className="flex items-center gap-2 font-display text-2xl"><Wallet size={22} /> To confirm {open.length ? "(" + open.length + ")" : ""}</h2>
        {!open.length && <p className="text-sm text-[#785c58]">Nothing waiting. New payments appear here and you get a notification.</p>}
        {(open as Row[]).map(r => {
          const w = what(r);
          return (
            <article key={r.id} className="space-y-3 border-t border-[#E8BAB9] pt-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <strong className="text-lg">{ugx(r.amount_ugx)} · {r.network || "Mobile money"}</strong>
                <span className="text-xs text-[#785c58]">{date(r.created_at)}</span>
              </div>
              <dl className="grid gap-1 text-sm sm:grid-cols-2">
                <div><dt className="inline text-[#785c58]">Paid from: </dt><dd className="inline font-mono">{r.payer_phone || "not given"}</dd></div>
                <div><dt className="inline text-[#785c58]">Registered name: </dt><dd className="inline font-semibold">{r.payer_name || "not given"}</dd></div>
                <div><dt className="inline text-[#785c58]">Transaction ID: </dt><dd className="inline font-mono font-semibold">{r.transaction_id || "not given"}</dd></div>
                <div><dt className="inline text-[#785c58]">Member: </dt><dd className="inline"><Link className="underline" href={"/studio/clients/" + r.user_id}>{r.member || "Ella member"}</Link>{r.member_phone ? " · " + r.member_phone : ""}</dd></div>
                <div><dt className="inline text-[#785c58]">For: </dt><dd className="inline"><Link className="underline" href={w.href}>{w.text}</Link></dd></div>
              </dl>
              {r.order_status === "Cancelled" && <p role="status" className="rounded-xl bg-[#F6DAD5] p-3 text-sm"><strong>This order was cancelled.</strong> Confirm only if the money arrived. The order will then show a refund to send.</p>}
              <div className="grid gap-2">
                <form action={confirmPayment}>
                  <input type="hidden" name="payment" value={r.id} />
                  <button className={primary + " w-full"}>Confirm payment received</button>
                </form>
                <form action={rejectPayment} className="flex min-w-0 gap-2">
                  <input type="hidden" name="payment" value={r.id} />
                  <input name="note" maxLength={300} className={cin + " min-w-0 flex-1"} placeholder="Reason, e.g. amount was short (optional)" />
                  <button className={secondary + " shrink-0"}>Not received</button>
                </form>
                <PaymentEditor p={r} back="/studio/payments" />
              </div>
            </article>
          );
        })}
      </div>

      <div className={cbox}>
        <h2 className="flex items-center gap-2 font-display text-2xl"><Smartphone size={22} /> Where members pay</h2>
        <p className="text-sm text-[#785c58]">Members see these numbers and names when they pay. Leave a network blank to hide it.</p>
        <SafeForm action={savePaymentSettings} success="Payment details saved" className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">MTN Mobile Money number<input name="mtn_number" type="tel" className={cin} defaultValue={settings.mtn_number} placeholder="0772 123456" /></label>
            <label className="block text-sm">Registered name (MTN)<input name="mtn_name" className={cin} defaultValue={settings.mtn_name} placeholder="Name shown when paying" /></label>
            <label className="block text-sm">Airtel Money number<input name="airtel_number" type="tel" className={cin} defaultValue={settings.airtel_number} placeholder="0752 123456" /></label>
            <label className="block text-sm">Registered name (Airtel)<input name="airtel_name" className={cin} defaultValue={settings.airtel_name} placeholder="Name shown when paying" /></label>
          </div>
          <label className="block text-sm">Extra instructions (optional)<textarea name="instructions" maxLength={600} className={cin} defaultValue={settings.instructions} placeholder="e.g. Use your full name as the reason for payment." /></label>
          <button className={primary}>Save payment details</button>
        </SafeForm>
      </div>

      <div className={cbox}>
        <h2 className="flex items-center gap-2 font-display text-2xl"><History size={22} /> Recently reviewed</h2>
        {!done.length && <p className="text-sm text-[#785c58]">No reviewed payments yet.</p>}
        {(done as Row[]).map(r => {
          const w = what(r);
          return (
            <div key={r.id} id={r.id} className="scroll-mt-20 space-y-2 border-t border-[#E8BAB9] pt-2 text-sm">
              <div className="flex flex-wrap justify-between gap-2">
                <span><strong>{r.status}</strong> · {ugx(r.amount_ugx)} · {payerLine(r)} · <Link className="underline" href={"/studio/clients/" + r.user_id}>{r.member || "Ella member"}</Link> · <Link className="underline" href={w.href}>{w.text}</Link>{r.review_note ? " · " + r.review_note : ""}</span>
                <span className="text-xs text-[#785c58]">{r.reviewed_at ? date(r.reviewed_at) : ""}{r.reviewer ? (r.recorded_by ? " · recorded by " : " · ") + r.reviewer : ""}</span>
              </div>
              <PaymentEditor p={r} back="/studio/payments" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
