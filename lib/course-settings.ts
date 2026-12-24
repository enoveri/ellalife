import "server-only";
import sharp from "sharp";
import { Say } from "./say";
import { categories } from "./course-design";
export async function settings(f: FormData) {
  const category = Number(f.get("category")),
    price = f.get("fee") === "free" ? 0 : Number(f.get("price"));
  if (
    !Number.isInteger(category) ||
    !categories[category] ||
    !Number.isInteger(price) ||
    price < 0 ||
    price > 100000000 ||
    (!price && f.get("fee") !== "free")
  )
    throw new Say("Select Free or enter a valid fee in UGX");
  const file = f.get("cover");
  let image: string | null = null;
  if (file instanceof File && file.size) {
    if (file.size > 3145728) throw new Say("Choose an image under 3 MB");
    const source = sharp(Buffer.from(await file.arrayBuffer()), {
      limitInputPixels: 40000000,
    });
    const meta = await source.metadata().catch(() => {
      throw new Say("That image couldn't be opened. Choose JPG, PNG or WebP");
    });
    if (!["jpeg", "png", "webp"].includes(meta.format || ""))
      throw new Say("Choose JPG, PNG or WebP");
    image = (
      await source
        .rotate()
        .resize(1400, 735, { fit: "cover" })
        .webp({ quality: 86 })
        .toBuffer()
    ).toString("base64");
  }
  return { category, price, image, remove: f.has("removeCover") };
}
