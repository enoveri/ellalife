import { db, roomAccess } from "@/lib/programs";
import { auth } from "@/lib/auth/server";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { flyer } from "@/lib/flyer";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: slug } = await params;
  const uuid = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;
  const parts = slug.split(".");
  const jpeg = parts.length === 3 && uuid.test(parts[1]) && parts[2] === "jpg";
  const id = jpeg ? parts[0] : slug;
  if (!uuid.test(id))
    return new Response(null, { status: 404 });
  const [p] =
    await db()`select p.title,p.category,p.price_ugx,p.duration_days,p.self_paced,p.published,encode(a.image,'base64') image,a.file from ella.programs p left join ella.program_art a on a.id=p.art_id where p.id=${id}::uuid`;
  if (!p) return new Response(null, { status: 404 });
  if (!p.published) {
    const { data } = await auth.getSession();
    if (!data?.user || !(await roomAccess(data.user.id, id)))
      return new Response(null, { status: 404 });
  }
  const dir = process.cwd() + "/public/course-art/";
  const bytes = p.image
    ? Buffer.from(p.image, "base64")
    : await readFile(dir + (p.file || p.category + ".webp"));
  const headers = {
    "Cache-Control": p.published
      ? "public, max-age=300, s-maxage=3600"
      : "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (!jpeg && !new URL(req.url).searchParams.has("flyer"))
    return new Response(new Uint8Array(bytes), {
      headers: { ...headers, "Content-Type": "image/webp" },
    });
  const photo = await sharp(bytes)
    .resize(600, 630, { fit: "cover", position: "centre" })
    .jpeg()
    .toBuffer();
  const rendered = flyer(
    p,
    photo,
    await readFile(dir + "fraunces.woff"),
    await readFile(dir + "inter.woff"),
    headers,
  );
  if (!jpeg) return rendered;
  const bytesJpg = await sharp(Buffer.from(await rendered.arrayBuffer()))
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(bytesJpg), {
    headers: {
      ...headers,
      "Content-Type": "image/jpeg",
      "Content-Length": String(bytesJpg.length),
    },
  });
}
