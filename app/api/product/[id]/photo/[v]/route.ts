import {db} from "@/lib/programs";
import {imageResponse} from "@/lib/site";
export const dynamic = "force-dynamic";

/** Where the first products' photos used to be kept. */
const OLD = "https://ella-growth-demo.vercel.app/products/";

/** A product's photo. The first request for an old photo copies it into our own database. */
export async function GET(_: Request, {params}: {params: Promise<{id: string; v: string}>}) {
  const id = (await params).id.slice(0, 80);
  const s = db();
  const [r] = await s`select photo_mime, photo_data, image_url from ella.products where id = ${id}`;
  const keep = "public, max-age=31536000, immutable";
  if (r?.photo_data) return imageResponse(r.photo_mime, r.photo_data, keep);
  if (!r?.image_url?.startsWith(OLD)) return new Response(null, {status: 404});
  try {
    const res = await fetch(r.image_url, {signal: AbortSignal.timeout(8000)});
    const data = Buffer.from(await res.arrayBuffer());
    if (!res.ok || data[0] !== 0xff || data[1] !== 0xd8 || data.length > 600000) throw Error("Not a photo");
    await s`update ella.products set photo_mime = 'image/jpeg', photo_data = ${data}, image_url = null where id = ${id} and photo_data is null and image_url = ${r.image_url}`;
    return imageResponse("image/jpeg", data, keep);
  } catch (e) {
    console.error("Couldn't copy the photo of", id, e);
    return Response.redirect(r.image_url, 307);
  }
}
