import {db, date} from "@/lib/programs";
import {latestPayment, paymentSettings, networks, ugx, type PayKind} from "@/lib/payments";
import {PaymentForm} from "@/components/payment-form";

/**
 * Shows a member where their payment stands for one item, and the form to pay
 * (again) when nothing is awaiting confirmation. Used on programs, consultations and orders.
 */
export async function PaymentPanel({kind, refId, userId, amount, label}: {kind: PayKind; refId: string; userId: string; amount: number; label?: string}) {
  const [last, settings, profile] = await Promise.all([
    latestPayment(kind, refId, userId),
    paymentSettings(),
    db()`select phone from ella.profiles where user_id = ${userId}::uuid`,
  ]);
  if (last?.status === "Confirmed") {
    return <p className="rounded-xl bg-[#FFF2EC] p-3 text-sm"><strong>Paid ✓</strong> {ugx(last.amount_ugx)} by {last.network} · confirmed</p>;
  }
  if (last?.status === "Submitted") {
    return (
      <p className="rounded-xl bg-[#FFF2EC] p-3 text-sm">
        <strong>Awaiting confirmation.</strong> You sent {ugx(last.amount_ugx)} by {last.network} (transaction ID <span className="font-mono">{last.transaction_id}</span>) on {date(last.created_at)}. Ella will confirm it shortly.
      </p>
    );
  }
  return (
    <div className="space-y-3">
      {last?.status === "Rejected" ? (
        <p role="status" className="rounded-xl border border-[#9D4455] p-3 text-sm">
          Ella couldn't confirm your last payment (transaction ID <span className="font-mono">{last.transaction_id}</span>){last.review_note ? ": " + last.review_note : "."} Please check the details and submit again.
        </p>
      ) : null}
      <PaymentForm kind={kind} refId={refId} amount={ugx(amount)} networks={networks(settings)} instructions={settings.instructions}
        defaultPhone={String(profile[0]?.phone || "")} label={label} />
    </div>
  );
}
