import {auth} from "@/lib/auth/server";
import {db} from "@/lib/programs";
import {paymentSettings, networks} from "@/lib/payments";
import {listProducts} from "@/lib/shop";
import {CheckoutFlow} from "@/components/checkout-flow";

export const dynamic = "force-dynamic";

export default async function Checkout() {
  const [{data}, settings, products] = await Promise.all([auth.getSession(), paymentSettings(), listProducts()]);
  const u = data?.user;
  const [profile, last] = u ? await Promise.all([
    db()`select display_name, phone, city from ella.profiles where user_id = ${u.id}::uuid`,
    // Start from where their last order went, so repeat orders are quick.
    db()`select delivery from ella.orders where user_id = ${u.id}::uuid order by created_at desc limit 1`,
  ]) : [[], []];
  const p = profile[0] || {};
  const d = ((last[0]?.delivery || {}) as Record<string, unknown>);
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const num = (v: unknown) => (typeof v === "number" ? v : null);
  return (
    <CheckoutFlow
      products={products}
      signedIn={!!u}
      networks={networks(settings)}
      instructions={settings.instructions}
      initial={{
        name: str(d.name) || String(p.display_name || u?.name || ""),
        phone: str(d.phone) || String(p.phone || ""),
        email: str(d.email) || String(u?.email || ""),
        town: str(d.town) || String(p.city || ""),
        area: str(d.area), address: str(d.address), notes: str(d.notes),
        lat: num(d.lat), lng: num(d.lng),
      }}
    />
  );
}
