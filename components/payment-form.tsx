"use client";
import {useActionState, useState} from "react";
import {submitPayment, type PayState} from "@/app/payments/actions";

export type PayNetwork = {network: "MTN" | "Airtel"; label: string; number: string; name: string};

const field = "ui-input";
const button = "ui-btn w-full";

/** Where to send the money. Shared by the payment form and the shop checkout. */
export function PayInstructions({amount, networks, instructions}: {amount: string; networks: PayNetwork[]; instructions?: string}) {
  return (
    <div className="space-y-2 rounded-xl bg-[#FFF2EC] p-3 text-sm">
      <p>Send <strong>{amount}</strong> by mobile money to:</p>
      <ul className="space-y-1">
        {networks.map(n => (
          <li key={n.network}><strong>{n.label}:</strong> <span className="font-mono">{n.number}</span>{n.name ? " (" + n.name + ")" : ""}</li>
        ))}
      </ul>
      {instructions ? <p className="whitespace-pre-wrap">{instructions}</p> : null}
      <p className="text-xs text-[#785c58]">Then tell us who paid: the number you paid from and the name registered on it. Add the transaction ID from the SMS if you have it. Ella checks and confirms, usually within a day.</p>
    </div>
  );
}

export type PayValue = {network: string; phone: string; name: string; transaction: string};

/** Who paid: network, number, registered name, and the transaction ID if they have it. */
export function PayFields({networks, defaultPhone, defaultName, value, onChange}: {
  networks: PayNetwork[];
  defaultPhone?: string;
  defaultName?: string;
  value?: PayValue;
  onChange?: (v: PayValue) => void;
}) {
  const controlled = !!value && !!onChange;
  const [network, setNetwork] = useState(networks[0]?.network || "MTN");
  const current = controlled ? value!.network || networks[0]?.network : network;
  const pick = (n: string) => (controlled ? onChange!({...value!, network: n}) : setNetwork(n as "MTN"));
  return (
    <div className="space-y-3">
      <fieldset className="space-y-2">
        <legend className="text-sm">I paid with</legend>
        <div className="flex flex-wrap gap-2">
          {networks.map(n => (
            <label key={n.network} className={"flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm " + (current === n.network ? "border-[#9D4455] bg-white font-semibold" : "border-[#E8BAB9]")}>
              <input type="radio" name="network" value={n.network} checked={current === n.network} onChange={() => pick(n.network)} />
              {n.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span>Mobile money number you paid from</span>
          <input name="payer_phone" type="tel" required className={field} autoComplete="tel" placeholder="0772 123456"
            {...(controlled ? {value: value!.phone, onChange: e => onChange!({...value!, phone: e.target.value})} : {defaultValue: defaultPhone})} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Name registered on that number</span>
          <input name="payer_name" required minLength={2} maxLength={100} className={field} autoComplete="name" placeholder="As shown when sending money"
            {...(controlled ? {value: value!.name, onChange: e => onChange!({...value!, name: e.target.value})} : {defaultValue: defaultName})} />
        </label>
      </div>
      <label className="block space-y-1 text-sm">
        <span>Transaction ID <span className="text-[#785c58]">(optional, but it helps Ella find your payment faster)</span></span>
        <input name="transaction_id" className={field + " font-mono"} autoComplete="off" spellCheck={false} maxLength={40} placeholder="e.g. 12345678901"
          {...(controlled ? {value: value!.transaction, onChange: e => onChange!({...value!, transaction: e.target.value})} : {})} />
      </label>
    </div>
  );
}

/** Instructions plus a form that tells Ella who paid for a program, consultation or order. */
export function PaymentForm({kind, refId, amount, networks, instructions, defaultPhone, defaultName, label = "Submit payment"}: {
  kind: "program" | "consultation" | "order";
  refId: string;
  amount: string;
  networks: PayNetwork[];
  instructions?: string;
  defaultPhone?: string;
  defaultName?: string;
  label?: string;
}) {
  const [state, action, pending] = useActionState<PayState, FormData>(submitPayment, {});
  if (!networks.length) return <p className="text-sm">Mobile money payment details are not set up yet. Please check back soon or contact Ella.</p>;
  if (state.ok) return <p className="rounded-xl bg-[#FFF2EC] p-3 text-sm">Thank you. Your payment was sent to Ella for confirmation. You'll get a notification once it's confirmed.</p>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="ref" value={refId} />
      <PayInstructions amount={amount} networks={networks} instructions={instructions} />
      <PayFields networks={networks} defaultPhone={defaultPhone} defaultName={defaultName} />
      {state.error ? <p role="alert" className="text-sm font-semibold text-[#9D4455]">{state.error}</p> : null}
      <button className={button} disabled={pending}>{pending ? "Sending…" : label}</button>
    </form>
  );
}
