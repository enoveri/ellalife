import "server-only";
import {db} from "@/lib/programs";
import type {Product} from "@/lib/products";

type Row = Record<string, any>;
/** The time of the last photo change is part of the address, so a photo can be kept by the browser for good. */
export const productPhoto = (r: Row) => (r.has_photo ? `/api/product/${r.id}/photo/${r.v}` : null);
const shape = (r: Row): Product => ({
  id: r.id, name: r.name, category: r.category, description: r.description, price: Number(r.price),
  image: productPhoto(r), left: r.stock === null ? null : Number(r.stock), featured: !!r.featured,
});

/** Everything on sale, newest first. */
export async function listProducts(): Promise<Product[]> {
  return (await db()`select id, name, category, description, price, stock, featured, photo_data is not null or image_url is not null as has_photo, extract(epoch from photo_at)::bigint as v
    from ella.products where status = 'Published' order by created_at desc, name limit 500`).map(shape);
}
