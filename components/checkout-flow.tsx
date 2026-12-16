"use client";
import {useState, useTransition, type FormEvent} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {Button} from "@/components/ui/button";
import {useBag, clearBag} from "@/lib/bag";
import {money} from "@/lib/products";
import {placeOrder} from "@/app/payments/actions";
import {PayInstructions, PayFields, type PayNetwork} from "@/components/payment-form";

const input = "w-full min-w-0 rounded-md border border-border bg-white/70 p-3";
type Contact = {name: string; phone: string; email: string; town: string; address: string};

export function CheckoutFlow({signedIn, networks, instructions, initial}: {signedIn: boolean; networks: PayNetwork[]; instructions: string; initial: Contact}) {
  const {lines, subtotal, count} = useBag();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [delivery, setDelivery] = useState("Delivery");
  const [contact, setContact] = useState<Contact>(initial);
  const [pay, setPay] = useState<{network: string; phone: string; transaction: string}>({network: networks[0]?.network || "", phone: initial.phone, transaction: ""});
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  // One key per checkout, so a double tap or a retry never creates two orders.
  const [requestKey] = useState(() => crypto.randomUUID());
  const next = (e: FormEvent) => { e.preventDefault(); setError(""); setStep(s => s + 1); };

  function submit() {
    setError("");
    start(async () => {
      const r = await placeOrder({
        requestKey, lines: lines.map(p => ({id: p.id, qty: p.qty})), contact, delivery,
        network: pay.network, payerPhone: pay.phone, transactionId: pay.transaction,
      });
      if (r.id) { clearBag(); router.push("/customer/orders/" + r.id); }
      else setError(r.error || "Something went wrong. Please try again.");
    });
  }

  if (!count) return <section className="space-y-4 p-8"><h1 className="font-display text-3xl">Your bag is empty.</h1><Button asChild><Link href="/shop">Explore the shop</Link></Button></section>;

  const body = !signedIn ? (
    <div className="space-y-3">
      <h2 className="font-display text-2xl">Sign in to order</h2>
      <p>Sign in so Ella can confirm your payment and keep you updated on delivery. Your bag stays saved on this device.</p>
      <Button asChild className="w-full"><Link href="/auth">Sign in</Link></Button>
    </div>
  ) : !networks.length ? (
    <div className="space-y-3">
      <h2 className="font-display text-2xl">Ordering opens soon</h2>
      <p>Online payment isn't set up yet. Your bag is saved, so please check back soon, or contact Ella to order.</p>
    </div>
  ) : step === 0 ? (
    <form className="space-y-3" onSubmit={next}>
      <h2 className="font-display text-2xl">Contact & delivery</h2>
      {(["name", "phone", "email", "town", "address"] as const).map(k => (
        <label className="block space-y-1 text-sm" key={k}>
          <span>{{name: "Full name", phone: "Phone", email: "Email", town: "Town or district", address: "Delivery address / pickup preference"}[k]}</span>
          <input required={k !== "address" && k !== "email"} className={input} type={k === "email" ? "email" : k === "phone" ? "tel" : "text"} value={contact[k]} onChange={e => setContact({...contact, [k]: e.target.value})} />
        </label>
      ))}
      {["Delivery", "Pickup"].map(x => <label key={x} className="flex items-center gap-3 border border-border p-3"><input type="radio" checked={delivery === x} onChange={() => setDelivery(x)} />{x}</label>)}
      <Button className="w-full" type="submit">Continue to payment</Button>
    </form>
  ) : step === 1 ? (
    <form className="space-y-3" onSubmit={next}>
      <h2 className="font-display text-2xl">Pay by mobile money</h2>
      <PayInstructions amount={money(subtotal)} networks={networks} instructions={instructions} />
      <PayFields networks={networks} value={pay} onChange={setPay} />
      <Button className="w-full" type="submit">Review order</Button>
      <Button variant="outline" className="w-full" onClick={() => setStep(0)} type="button">Back</Button>
    </form>
  ) : (
    <div className="space-y-4">
      <h2 className="font-display text-2xl">Review your order</h2>
      <p>{contact.name}<br />{contact.phone}{contact.email ? " · " + contact.email : ""}<br />{contact.town}{contact.address ? " · " + contact.address : ""}</p>
      <p>{delivery} · Paid {money(subtotal)} by {pay.network} · Transaction ID <span className="font-mono">{pay.transaction}</span></p>
      <p className="text-sm">Ella will check your payment and confirm your order. You'll get a notification.</p>
      {error ? <p role="alert" className="text-sm font-semibold text-[#9D4455]">{error}</p> : null}
      <Button className="w-full" onClick={submit} disabled={pending}>{pending ? "Placing order…" : "Place order"}</Button>
      <Button variant="outline" className="w-full" onClick={() => setStep(1)} disabled={pending}>Back</Button>
    </div>
  );

  return (
    <section className="space-y-6 p-4 md:p-10">
      <Link href="/bag" className="text-sm text-olive">← Shopping bag</Link>
      <h1 className="font-display text-4xl">Make it yours.</h1>
      <div className="grid grid-cols-3 gap-2">
        {["Delivery", "Payment", "Review"].map((x, i) => <div key={x} className={"border-b-2 py-2 text-center text-sm " + (i <= step && signedIn ? "border-olive font-bold text-olive" : "border-border")}>{i + 1}. {x}</div>)}
      </div>
      <div className="grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4 border border-border bg-white/50 p-4">{body}</div>
        <aside className="h-fit space-y-4 border border-border bg-white/60 p-5">
          <h2 className="font-display text-2xl">Your items</h2>
          {lines.map(p => <div className="flex justify-between gap-3 text-sm" key={p.id}><span>{p.name} × {p.qty}</span><strong className="shrink-0">{money(p.qty * p.price)}</strong></div>)}
          <div className="flex justify-between border-t border-border pt-3 font-bold"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <p className="text-xs">Any delivery cost is agreed with Ella when arranging delivery.</p>
        </aside>
      </div>
    </section>
  );
}
