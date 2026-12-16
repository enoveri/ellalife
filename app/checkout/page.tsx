import {auth} from "@/lib/auth/server";
import {db} from "@/lib/programs";
import {paymentSettings, networks} from "@/lib/payments";
import {CheckoutFlow} from "@/components/checkout-flow";

export const dynamic = "force-dynamic";

export default async function Checkout() {
  const [{data}, settings] = await Promise.all([auth.getSession(), paymentSettings()]);
  const u = data?.user;
  const profile = u ? (await db()`select display_name, phone, city from ella.profiles where user_id = ${u.id}::uuid`)[0] : null;
  return (
    <CheckoutFlow
      signedIn={!!u}
      networks={networks(settings)}
      instructions={settings.instructions}
      initial={{name: String(profile?.display_name || u?.name || ""), phone: String(profile?.phone || ""), email: String(u?.email || ""), town: String(profile?.city || ""), address: ""}}
    />
  );
}
