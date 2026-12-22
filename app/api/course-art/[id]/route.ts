import { db } from "@/lib/programs";
import { getAdmin } from "@/lib/auth/admin";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { flyer } from "@/lib/flyer";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id))
    return new Response(null, { status: 404 });
  const [p] =
    await db()`select p.title,p.category,p.price_ugx,p.duration_days,p.self_paced,p.published,encode(a.image,'base64') image from ella.programs p left join ella.program_art a on a.id=p.art_id where p.id=${id}::uuid`;
  if (!p || (!p.published && !(await getAdmin())))
    return new Response(null, { status: 404 });
  const dir = process.cwd() + "/public/course-art/";
  const bytes = p.image
    ? Buffer.from(p.image, "base64")
    : await readFile(dir + p.category + ".webp");
  const headers = {
    "Cache-Control": p.published
      ? "public, max-age=300, s-maxage=3600"
      : "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (!new URL(req.url).searchParams.has("flyer"))
    return new Response(new Uint8Array(bytes), {
      headers: { ...headers, "Content-Type": "image/webp" },
    });
  const photo = await sharp(bytes)
    .resize(600, 630, { fit: "cover", position: "centre" })
    .jpeg()
    .toBuffer();
  return flyer(
    p,
    photo,
    await readFile(dir + "fraunces.woff"),
    await readFile(dir + "inter.woff"),
    headers,
  );
}
