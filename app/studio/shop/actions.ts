"use server";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {requireAdmin} from "@/lib/auth/admin";
import {db, field} from "@/lib/programs";
import {parseImage, slugify} from "@/lib/site";
import {Say, tell} from "@/lib/say";

function refresh() {
  for (const path of ["/", "/shop", "/bag", "/checkout", "/sitemap.xml", "/studio/shop"]) revalidatePath(path);
  revalidatePath("/shop/[id]", "page");
  revalidatePath("/studio/shop/[id]", "page");
}

/** A whole number, allowing "45,000". */
const whole = (v: FormDataEntryValue | null) => {
  const t = String(v ?? "").replace(/[,\s]/g, "");
  return /^\d{1,9}$/.test(t) ? Number(t) : NaN;
};

/** Adds or changes a product. The button pressed decides whether it is on sale. */
export async function saveProduct(f: FormData) {
  await requireAdmin();
  return tell(async () => {
    const s = db();
    const id = field(f, "id", 80);
    const name = field(f, "name", 120), description = String(f.get("description") || "").trim().slice(0, 2000);
    const category = field(f, "new_category", 40) || field(f, "category", 40);
    const price = whole(f.get("price"));
    const counted = f.get("counted") === "yes", stock = counted ? whole(f.get("stock")) : null;
    if (!name) throw new Say("Give the product a name.");
    if (!category) throw new Say("Choose a category, or type a new one.");
    if (!(price >= 1 && price <= 100_000_000)) throw new Say("Enter the price as a whole amount in UGX.");
    if (stock !== null && !(stock >= 0 && stock <= 100_000)) throw new Say("Enter how many you have, or 0 if it is sold out.");
    const img = parseImage(f.get("photo"), 600000);
    if (f.get("photo") && !img) throw new Say("That photo couldn't be used. Try a JPEG or PNG.");
    const live = f.get("intent") !== "hide", featured = f.get("featured") === "yes";
    const status = live ? "Published" : "Draft";
    if (id) {
      // Stock is only set when Ella changed it, so an order that arrived meanwhile is still counted.
      const before = field(f, "stock_before", 12), touched = (stock === null ? "" : String(stock)) !== before;
      const [r] = await s`update ella.products set name = ${name}, category = ${category}, description = ${description}, price = ${price},
          stock = case when ${touched} then ${stock}::int else stock end, featured = ${featured}, status = ${status}, updated_at = now(),
          photo_mime = case when ${!!img} then ${img?.mime ?? null}::text else photo_mime end, photo_data = case when ${!!img} then ${img?.data ?? null}::bytea else photo_data end,
          photo_at = case when ${!!img} then now() else photo_at end
        where id = ${id} returning id, photo_data is not null or image_url is not null as has_photo`;
      if (!r) throw new Say("This product no longer exists.");
      refresh();
      redirect(`/studio/shop/${id}?saved=${live ? "live" : "hidden"}`);
    }
    if (live && !img) throw new Say("Add a photo before putting it on sale, or keep it hidden for now.");
    let made = "";
    for (let n = 1; n < 50 && !made; n++) {
      const key = slugify(name).slice(0, 60) + (n > 1 ? "-" + n : "");
      made = (await s`insert into ella.products (id, name, category, description, price, stock, featured, status, photo_mime, photo_data)
        values (${key}, ${name}, ${category}, ${description}, ${price}, ${stock}, ${featured}, ${status}, ${img?.mime ?? null}, ${img?.data ?? null})
        on conflict (id) do nothing returning id`)[0]?.id || "";
    }
    if (!made) throw new Say("Choose a different name.");
    refresh();
    redirect(`/studio/shop/${made}?saved=${live ? "live" : "hidden"}`);
  });
}

/** Removes a product nobody has ordered. One that has been ordered is hidden instead, so orders stay complete. */
export async function deleteProduct(f: FormData) {
  await requireAdmin();
  const id = field(f, "id", 80);
  const [gone] = await db()`delete from ella.products p where id = ${id} and not exists (select 1 from ella.order_items i where i.product_id = p.id) returning id`;
  refresh();
  redirect(gone ? "/studio/shop?deleted=1" : `/studio/shop/${id}?saved=ordered`);
}
