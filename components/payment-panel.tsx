import {db, date} from "@/lib/programs";
import {latestPayment, paymentSettings, networks, ugx, payerLine, type PayKind} from "@/lib/payments";
import {PaymentForm} from "@/components/payment-form";

/**
 * Shows a member where their payment stands for one item, and the form to pay
 * (again) when nothing is awaiting confirmation. Used on programs, consultations and orders.
 */
export async function PaymentPanel({kind, refId, userId, amount, label, paid}: {kind: PayKind; refId: string; userId: string; amount: number; label?: string; paid?: boolean}) {
  const [last, settings, profile] = await Promise.all([
    latestPayment(kind, refId, userId),
    paymentSettings(),
    db()`select phone, display_name from ella.profiles where user_id = ${userId}::uuid`,
  ]);
  if (paid) return <p className="rounded-xl bg-[#FFF2EC] p-3 text-sm"><strong>Paid ✓</strong> {ugx(amount)}{last?.status === "Confirmed" ? " · " + payerLine(last) : ""}</p>;
  // Ella can mark an item unpaid again; then a confirmed payment no longer counts.
  if (last?.status === "Confirmed" && paid !== false) {
    return <p className="rounded-xl bg-[#FFF2EC] p-3 text-sm"><strong>Paid ✓</strong> {ugx(last.amount_ugx)} · {payerLine(last)} · confirmed</p>;
  }
  if (last?.status === "Submitted") {
    return (
      <p className="rounded-xl bg-[#FFF2EC] p-3 text-sm">
        <strong>Awaiting confirmation.</strong> You sent {ugx(last.amount_ugx)} ({payerLine(last)}) on {date(last.created_at)}. Ella will confirm it shortly.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      {last?.status === "Rejected" ? (
        <p role="status" className="rounded-xl border border-[#9D4455] p-3 text-sm">
          Ella couldn't confirm your last payment ({payerLine(last)}){last.review_note ? ": " + last.review_note : "."} Please check the details and submit again.
        </p>
      ) : null}
      <PaymentForm kind={kind} refId={refId} amount={ugx(amount)} networks={networks(settings)} instructions={settings.instructions}
        defaultPhone={String(profile[0]?.phone || "")} defaultName={String(profile[0]?.display_name || "")} label={label} />
    </div>
  );
}
