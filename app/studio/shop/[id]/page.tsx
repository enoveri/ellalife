import Link from "next/link";
import {notFound} from "next/navigation";
import {CheckCircle2, ExternalLink} from "lucide-react";
import {requireAdmin} from "@/lib/auth/admin";
import {db} from "@/lib/programs";
import {productPhoto} from "@/lib/shop";
import {ImageField} from "@/components/image-field";
import {SafeForm} from "@/components/safe-form";
import {StockField} from "@/components/stock-field";
import {deleteProduct, saveProduct} from "../actions";

export const dynamic = "force-dynamic";
export const metadata = {title: "Product"};
const label = "block text-[13px] font-semibold text-[#785c58]";
const NOTES: Record<string, string> = {
  live: "Saved. It's on sale in the shop.",
  hidden: "Saved. It's hidden from the shop.",
  ordered: "Someone has ordered this, so it can't be deleted. Hide it from the shop instead.",
};

export default async function EditProduct({params, searchParams}: {params: Promise<{id: string}>; searchParams: Promise<{saved?: string}>}) {
  await requireAdmin();
  const {id} = await params, {saved} = await searchParams, s = db();
  const [found, categories] = await Promise.all([
    id === "new" ? [] : s`select id, name, category, description, price, stock, status, featured, updated_at, photo_data is not null or image_url is not null as has_photo, extract(epoch from photo_at)::bigint as v,
      exists (select 1 from ella.order_items i where i.product_id = p.id) as ordered from ella.products p where id = ${id}`,
    s`select distinct category from ella.products order by 1`,
  ]);
  const p = found[0];
  if (id !== "new" && !p) notFound();
  const live = p?.status === "Published";
  return (
    <section className="mx-auto max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <Link href="/studio/shop" className="ui-link">‹ All products</Link>
      <header className="flex items-end justify-between gap-3"><div className="space-y-1.5"><p className="ui-eyebrow">{p ? (live ? "On sale" : "Hidden") : "Shop"}</p><h1 className="font-display text-[30px] leading-[1.08]">{p ? p.name : "Add a product"}</h1></div>{live && <Link href={"/shop/" + p.id} target="_blank" className="ui-link shrink-0">View <ExternalLink size={14} /></Link>}</header>
      {saved && NOTES[saved] && <p role="status" className="ui-card-tint flex items-center gap-2 p-3 text-[14px] font-medium text-[#833646]"><CheckCircle2 size={18} className="shrink-0" /> {NOTES[saved]}</p>}
      <SafeForm action={saveProduct} key={p ? String(p.updated_at) : "new"} className="space-y-4">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className="ui-card space-y-4 p-4">
          <div><p className={label}>Photo</p><div className="mt-2"><ImageField name="photo" current={p ? productPhoto(p) : null} max={1200} label="Add a photo" /></div></div>
          <label className={label}>Name<input name="name" required maxLength={120} defaultValue={p?.name || ""} placeholder="e.g. Scented soy candle" className="ui-input mt-1.5" /></label>
          <label className={label}>Price in UGX<input name="price" required inputMode="numeric" defaultValue={p ? Number(p.price).toLocaleString("en-US") : ""} placeholder="e.g. 45,000" className="ui-input mt-1.5" /></label>
          <label className={label}>Description <span className="font-normal text-[#A08A85]">(optional)</span><textarea name="description" rows={4} maxLength={2000} defaultValue={p?.description || ""} placeholder="Size, colours, what it is made of and why you chose it." className="ui-input mt-1.5" /></label>
        </div>
        <div className="ui-card space-y-4 p-4">
          <label className={label}>Category<select name="category" defaultValue={p?.category || ""} className="ui-input mt-1.5"><option value="">Choose a category</option>{categories.map(c => <option key={c.category}>{c.category}</option>)}</select></label>
          <label className={label}>Or a new category <span className="font-normal text-[#A08A85]">(optional)</span><input name="new_category" maxLength={40} className="ui-input mt-1.5" /></label>
        </div>
        <StockField stock={p && p.stock !== null ? Number(p.stock) : null} />
        <label className="ui-card flex cursor-pointer items-start gap-3 p-4"><span className="flex-1"><strong className="block text-[15px] font-semibold">Show on the home page</strong><small className="block text-[13px] text-[#785c58]">The newest ones you choose appear in the home page&apos;s shop row.</small></span><input type="checkbox" name="featured" value="yes" defaultChecked={!!p?.featured} className="ui-switch mt-1" /></label>
        <div className="grid gap-2">
          <button name="intent" value="live" className="ui-btn w-full">{live ? "Save changes" : "Put on sale"}</button>
          <button name="intent" value="hide" className="ui-btn-secondary w-full">{live ? "Save and hide from the shop" : "Save, keep hidden"}</button>
        </div>
      </SafeForm>
      {p && !p.ordered && <details className="pt-2"><summary className="cursor-pointer text-[13px] font-semibold text-[#9D4455]">Delete this product</summary><form action={deleteProduct} className="ui-card mt-2 space-y-2 p-4"><input type="hidden" name="id" value={p.id} /><p className="text-[13.5px]">This removes the product and its photo for good. To take it off sale for a while, hide it instead.</p><button className="ui-btn-secondary w-full !border-[#9D4455] !text-[#9D4455]">Delete product</button></form></details>}
    </section>
  );
}
