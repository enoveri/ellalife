import {cin, secondary} from "@/lib/consultations";
import {editPayment} from "@/app/studio/payments/actions";
import {ManualPaymentFields} from "@/components/manual-payment-fields";

type Row = {id: string; kind: string; amount_ugx: string | number; method: string; network: string | null; payer_phone: string | null; payer_name: string; transaction_id: string | null; status: string; review_note: string};

/** A fold-out form for Ella to correct a payment or change its status. */
export function PaymentEditor({p, back}: {p: Row; back: string}) {
  return (
    <details className="dash-add">
      <summary>Edit or override</summary>
      <form action={editPayment} className="space-y-3 pt-2">
        <input type="hidden" name="payment" value={p.id} />
        <input type="hidden" name="back" value={back} />
        <label className="block text-sm">Status
          <select name="status" defaultValue={p.status} className={cin}>
            <option value="Submitted">Waiting to confirm</option>
            <option value="Confirmed">Confirmed (received)</option>
            <option value="Rejected">Not received</option>
          </select>
        </label>
        <ManualPaymentFields d={{amount: p.amount_ugx, method: p.method, network: p.network, payer_phone: p.payer_phone, payer_name: p.payer_name, transaction_id: p.transaction_id, note: p.review_note}} />
        <p className="text-xs text-[#785c58]">
          {p.kind === "program" ? "Confirming gives program access. Un-confirming doesn't remove it: do that from the client's profile."
            : p.kind === "order" ? "Confirming marks the order paid. Un-confirming marks it unpaid again unless another payment covers it."
            : "Confirming marks the consultation paid."}
        </p>
        <button className={secondary + " w-full"}>Save payment</button>
      </form>
    </details>
  );
}
