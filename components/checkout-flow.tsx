"use client";
import {useState, useTransition, type FormEvent} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {Banknote, Check, LocateFixed, MapPin, Smartphone} from "lucide-react";
import {useBag, clearBag} from "@/lib/bag";
import {money, type Product} from "@/lib/products";
import {placeOrder} from "@/app/payments/actions";
import {PayInstructions, PayFields, type PayNetwork, type PayValue} from "@/components/payment-form";
import {mapsLink, placeLine, type Delivery} from "@/lib/delivery";

type Place = Omit<Delivery, "method">;

const LABELS: Record<"name" | "phone" | "email" | "town" | "area" | "address" | "notes", string> = {
  name: "Who receives the order",
  phone: "Phone the rider can call",
  email: "Email (optional)",
  town: "District or town",
  area: "Area, village or estate",
  address: "Street, building or nearest landmark",
  notes: "Directions for the rider (optional)",
};

export function CheckoutFlow({products, signedIn, networks, instructions, initial}: {products: Product[]; signedIn: boolean; networks: PayNetwork[]; instructions: string; initial: Place}) {
  const {lines, subtotal, count} = useBag(products);
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [place, setPlace] = useState<Place>(initial);
  const [method, setMethod] = useState<"momo" | "cod">(networks.length ? "momo" : "cod");
  const [pay, setPay] = useState<PayValue>({network: networks[0]?.network || "", phone: initial.phone, name: initial.name, transaction: ""});
  const [locating, setLocating] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  // One key per checkout, so a double tap or a retry never creates two orders.
  const [requestKey] = useState(() => crypto.randomUUID());
  const next = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (step === 0 && !place.address.trim() && place.lat === null) return setError("Add a street or landmark, or share your current location.");
    setStep(s => s + 1);
  };

  function locate() {
    if (!("geolocation" in navigator)) return setLocating("Your browser can't share a location. Please describe it instead.");
    setLocating("Finding you…");
    navigator.geolocation.getCurrentPosition(
      pos => { setPlace(p => ({...p, lat: +pos.coords.latitude.toFixed(6), lng: +pos.coords.longitude.toFixed(6)})); setLocating(`Location shared (accurate to about ${Math.round(pos.coords.accuracy)} m).`); },
      () => setLocating("We couldn't get your location. Allow location access, or describe where you are."),
      {enableHighAccuracy: true, timeout: 15000, maximumAge: 60000},
    );
  }

  function submit() {
    setError("");
    start(async () => {
      const r = await placeOrder({requestKey, lines: lines.map(p => ({id: p.id, qty: p.qty})), expected: subtotal, delivery: place, method, pay: method === "momo" ? pay : undefined});
      if (r.id) { clearBag(); router.push("/customer/orders/" + r.id); }
      else { setError(r.error || "Something went wrong. Please try again."); if (r.changed) router.refresh(); }
    });
  }

  if (!count) return (
    <section className="space-y-4 p-8">
      <h1 className="font-display text-3xl">Your bag is empty.</h1>
      <Link href="/shop" className="ui-btn">Explore the shop</Link>
    </section>
  );

  const map = mapsLink(place);
  const field = (k: keyof typeof LABELS, opts: {required?: boolean; type?: string; area?: boolean; auto?: string} = {}) => (
    <label className="block space-y-1 text-sm" key={k}>
      <span>{LABELS[k]}</span>
      {opts.area ? (
        <textarea className="ui-input !min-h-[72px]" maxLength={500} value={place[k] as string} onChange={e => setPlace({...place, [k]: e.target.value})} />
      ) : (
        <input required={opts.required} className="ui-input" type={opts.type || "text"} autoComplete={opts.auto} value={place[k] as string} onChange={e => setPlace({...place, [k]: e.target.value})} />
      )}
    </label>
  );

  const body = !signedIn ? (
    <div className="space-y-3">
      <h2 className="font-display text-2xl">Sign in to order</h2>
      <p>Sign in so Ella can confirm your order and keep you updated on delivery. Your bag stays saved on this device.</p>
      <Link href="/auth?next=%2Fcheckout" className="ui-btn w-full">Sign in</Link>
    </div>
  ) : step === 0 ? (
    <form className="space-y-4" onSubmit={next}>
      <div>
        <h2 className="font-display text-2xl">Where should we deliver?</h2>
        <p className="text-sm text-[#785c58]">We need your location for every order, so the rider can find you.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {field("name", {required: true, auto: "name"})}
        {field("phone", {required: true, type: "tel", auto: "tel"})}
        {field("town", {required: true, auto: "address-level2"})}
        {field("area", {required: true, auto: "address-level3"})}
      </div>
      {field("address", {auto: "street-address"})}
      <div className="space-y-2 rounded-2xl bg-[#FFF2EC] p-3 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="ui-btn ui-btn-secondary !min-h-10" onClick={locate}>
            <LocateFixed size={16} aria-hidden /> {place.lat !== null ? "Update my location" : "Use my current location"}
          </button>
          {place.lat !== null && (
            <button type="button" className="ui-link" onClick={() => { setPlace({...place, lat: null, lng: null}); setLocating(""); }}>Remove</button>
          )}
        </div>
        <p role="status" className="text-xs text-[#785c58]">
          {locating || (place.lat !== null ? "Location shared." : "Optional, but it makes delivery much easier.")}
          {place.lat !== null && map ? <> · <a className="underline" href={map} target="_blank" rel="noreferrer">Check it on the map</a></> : null}
        </p>
      </div>
      {field("notes", {area: true})}
      {field("email", {type: "email", auto: "email"})}
      {error ? <p role="alert" className="text-sm font-semibold text-[#9D4455]">{error}</p> : null}
      <button className="ui-btn w-full" type="submit">Continue to payment</button>
    </form>
  ) : step === 1 ? (
    <form className="space-y-4" onSubmit={next}>
      <h2 className="font-display text-2xl">How would you like to pay?</h2>
      <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
        {([
          ["momo", Smartphone, "Mobile money", networks.length ? "Pay now with MTN or Airtel" : "Not available yet"],
          ["cod", Banknote, "Cash on delivery", "Pay the rider when your order arrives"],
        ] as const).map(([v, Icon, title, sub]) => (
          <label key={v} className={"flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-sm " + (method === v ? "border-[#9D4455] bg-white shadow-sm" : "border-[#E8BAB9]") + (v === "momo" && !networks.length ? " opacity-50" : "")}>
            <input type="radio" name="method" className="mt-1" value={v} checked={method === v} disabled={v === "momo" && !networks.length} onChange={() => setMethod(v)} />
            <span className="space-y-0.5">
              <span className="flex items-center gap-2 font-semibold"><Icon size={16} aria-hidden /> {title}</span>
              <span className="block text-xs text-[#785c58]">{sub}</span>
            </span>
          </label>
        ))}
      </div>
      {method === "momo" ? (
        <>
          <PayInstructions amount={money(subtotal)} networks={networks} instructions={instructions} />
          <PayFields networks={networks} value={pay} onChange={setPay} />
        </>
      ) : (
        <p className="rounded-2xl bg-[#FFF2EC] p-3 text-sm">Have <strong>{money(subtotal)}</strong> ready, plus any delivery cost Ella agrees with you. You can also pay by mobile money later from your order page.</p>
      )}
      <button className="ui-btn w-full" type="submit">Review order</button>
      <button className="ui-btn ui-btn-secondary w-full" onClick={() => setStep(0)} type="button">Back</button>
    </form>
  ) : (
    <div className="space-y-4">
      <h2 className="font-display text-2xl">Review your order</h2>
      <div className="space-y-1 text-sm">
        <p className="flex items-center gap-2 font-semibold"><MapPin size={16} aria-hidden /> Deliver to</p>
        <p>{place.name} · {place.phone}{place.email ? " · " + place.email : ""}</p>
        <p>{placeLine(place)}{place.lat !== null ? " · location shared" : ""}</p>
        {place.notes ? <p className="text-[#785c58]">{place.notes}</p> : null}
      </div>
      <div className="space-y-1 text-sm">
        <p className="flex items-center gap-2 font-semibold"><Check size={16} aria-hidden /> Payment</p>
        {method === "momo"
          ? <p>{money(subtotal)} by {pay.network} from {pay.phone} ({pay.name}){pay.transaction ? <> · ID <span className="font-mono">{pay.transaction}</span></> : null}</p>
          : <p>Cash on delivery: {money(subtotal)}</p>}
      </div>
      <p className="text-sm text-[#785c58]">{method === "momo" ? "Ella will check your payment and confirm your order." : "Ella will confirm your order and arrange delivery."} You'll get a notification.</p>
      {error ? <p role="alert" className="text-sm font-semibold text-[#9D4455]">{error}</p> : null}
      <button className="ui-btn w-full" onClick={submit} disabled={pending}>{pending ? "Placing order…" : "Place order"}</button>
      <button className="ui-btn ui-btn-secondary w-full" onClick={() => setStep(1)} disabled={pending}>Back</button>
    </div>
  );

  return (
    <section className="space-y-6 p-4 md:p-10">
      <h1 className="font-display text-4xl">Make it yours.</h1>
      <ol className="flex gap-2">
        {["Delivery", "Payment", "Review"].map((x, i) => (
          <li key={x} className={"flex-1 border-b-2 py-2 text-center text-sm " + (i <= step && signedIn ? "border-[#9D4455] font-bold text-[#9D4455]" : "border-[#E8BAB9]")}>{i + 1}. {x}</li>
        ))}
      </ol>
      <div className="grid gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="ui-card space-y-4 p-4">{body}</div>
        <aside className="ui-card h-fit space-y-4 p-5">
          <h2 className="font-display text-2xl">Your items</h2>
          {lines.map(p => <div className="flex justify-between gap-3 text-sm" key={p.id}><span>{p.name} × {p.qty}</span><strong className="shrink-0">{money(p.qty * p.price)}</strong></div>)}
          <div className="flex justify-between border-t border-[#E8BAB9] pt-3 font-bold"><span>Subtotal</span><span>{money(subtotal)}</span></div>
          <p className="text-xs text-[#785c58]">Any delivery cost is agreed with Ella when arranging delivery.</p>
        </aside>
      </div>
    </section>
  );
}
