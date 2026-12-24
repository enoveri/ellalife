import Link from "next/link";
import {ChevronRight, Package, Plus} from "lucide-react";
import {requireAdmin} from "@/lib/auth/admin";
import {db} from "@/lib/programs";
import {money} from "@/lib/products";
import {productPhoto} from "@/lib/shop";

export const dynamic = "force-dynamic";
export const metadata = {title: "Shop"};

export default async function StudioShop({searchParams}: {searchParams: Promise<{deleted?: string}>}) {
  await requireAdmin();
  const q = await searchParams;
  const rows = await db()`select id, name, category, price, stock, status, featured, photo_data is not null or image_url is not null as has_photo, extract(epoch from photo_at)::bigint as v
    from ella.products order by (status = 'Published') desc, created_at desc, name limit 500`;
  const low = rows.filter(p => p.status === "Published" && p.stock !== null && p.stock <= 3);
  return (
    <section className="mx-auto max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <header className="space-y-1.5"><p className="ui-eyebrow">Ella Studio</p><h1 className="font-display text-[34px] leading-[1.05]">Shop</h1><p className="text-[15px] text-[#785c58]">Add products, change prices and photos, and keep count of what you have. Changes show in the shop straight away.</p></header>
      <Link href="/studio/shop/new" className="ui-btn w-full"><Plus size={18} /> Add a product</Link>
      {q.deleted && <p role="status" className="ui-card-tint p-3 text-[14px] text-[#833646]">Product deleted.</p>}
      {low.length > 0 && <p className="ui-card-tint p-3 text-[14px] text-[#833646]"><strong>Running low:</strong> {low.map(p => `${p.name} (${p.stock ? p.stock + " left" : "sold out"})`).join(", ")}</p>}
      {rows.length ? <div className="ui-list">{rows.map(p => {
        const photo = productPhoto(p);
        return (
          <Link key={p.id} href={"/studio/shop/" + p.id} className="ui-row">
            {photo ? <img src={photo} alt="" loading="lazy" className="h-14 w-14 flex-none rounded-xl border border-[rgba(69,44,41,.085)] bg-white object-contain p-1" /> : <span className="ui-icon"><Package size={19} /></span>}
            <span className="min-w-0 flex-1"><strong className="block truncate text-[15px] font-semibold">{p.name}</strong>
              <small className="block text-[13px] text-[#785c58]">{money(Number(p.price))} · {p.category}</small>
              <small className="mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-[#785c58]"><span className="ui-status" data-s={p.status === "Published" ? "Published" : "Closed"}>{p.status === "Published" ? "On sale" : "Hidden"}</span>{p.stock !== null && <span>{p.stock ? p.stock + " left" : "Sold out"}</span>}{p.featured && <span>On the home page</span>}</small></span>
            <ChevronRight size={17} className="text-[#A08A85]" />
          </Link>
        );
      })}</div> : <p className="ui-card p-6 text-center text-[15px] text-[#785c58]">No products yet. Add your first one above.</p>}
    </section>
  );
}
