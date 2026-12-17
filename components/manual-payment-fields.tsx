import {cin} from "@/lib/consultations";

type Defaults = {amount?: number | string | null; method?: string | null; network?: string | null; payer_phone?: string | null; payer_name?: string | null; transaction_id?: string | null; note?: string | null};

/** The payment details Ella can type in or correct. Only the amount is needed. */
export function ManualPaymentFields({d = {}, amountHint}: {d?: Defaults; amountHint?: string}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block text-sm">Amount (UGX)
        <input name="amount" inputMode="numeric" className={cin} defaultValue={d.amount ? String(d.amount) : ""} placeholder={amountHint || "e.g. 50000"} />
      </label>
      <label className="block text-sm">How it was paid
        <select name="method" className={cin} defaultValue={d.method || "cash"}>
          <option value="momo">Mobile money</option>
          <option value="cash">Cash</option>
          <option value="bank">Bank</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label className="block text-sm">Network (mobile money only)
        <select name="network" className={cin} defaultValue={d.network || ""}>
          <option value="">Not mobile money</option>
          <option value="MTN">MTN</option>
          <option value="Airtel">Airtel</option>
        </select>
      </label>
      <label className="block text-sm">Paid from (number)
        <input name="payer_phone" type="tel" className={cin} defaultValue={d.payer_phone || ""} />
      </label>
      <label className="block text-sm">Payer's name
        <input name="payer_name" maxLength={100} className={cin} defaultValue={d.payer_name || ""} />
      </label>
      <label className="block text-sm">Transaction ID or receipt
        <input name="transaction_id" maxLength={40} className={cin + " font-mono"} defaultValue={d.transaction_id || ""} />
      </label>
      <label className="block text-sm sm:col-span-2">Note (optional)
        <input name="note" maxLength={300} className={cin} defaultValue={d.note || ""} />
      </label>
    </div>
  );
}
