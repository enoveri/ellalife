import "server-only";
import {db} from "@/lib/programs";
import {mergeAbout} from "@/lib/about";

const MIMES = ["image/jpeg", "image/png", "image/webp"] as const;
type Mime = (typeof MIMES)[number];

/** Reads a data: URL made by <ImageField>, checking the type, the bytes and the size. */
export function parseImage(value: FormDataEntryValue | null, maxBytes: number): {mime: Mime; data: Buffer} | null {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(value || ""));
  if (!m) return null;
  const data = Buffer.from(m[2], "base64");
  if (!data.length || data.length > maxBytes) return null;
  const mime = m[1] as Mime;
  const ok = mime === "image/jpeg" ? data[0] === 0xff && data[1] === 0xd8
    : mime === "image/png" ? data.subarray(0, 4).toString("hex") === "89504e47"
    : data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WEBP";
  return ok ? {mime, data} : null;
}

export function imageResponse(mime: string, data: Uint8Array | Buffer, cache: string) {
  return new Response(new Uint8Array(data), {headers: {"Content-Type": mime, "Cache-Control": cache, "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'"}});
}

/** The colours Google uses for letter avatars. */
const GOOGLE = ["#1A73E8", "#D93025", "#188038", "#E37400", "#9334E6", "#007B83", "#C5221F", "#B06000", "#1967D2", "#A142F4"];
export function letterAvatar(name: string) {
  const n = name.trim() || "Ella";
  let h = 0;
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return {initial: n.charAt(0).toUpperCase(), color: GOOGLE[h % GOOGLE.length]};
}

/** A member's own photo first, then their Google photo, otherwise null (use a letter avatar). */
export async function photoUrl(user: {id: string; image?: string | null}) {
  const r = await db()`select extract(epoch from updated_at)::bigint as v from ella.profile_photos where user_id=${user.id}::uuid`;
  if (r[0]) return "/api/me/photo?v=" + r[0].v;
  const g = String(user.image || "");
  return /^https:\/\/[a-z0-9.-]+\.(googleusercontent|ggpht)\.com\//i.test(g) ? g : null;
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70).replace(/-+$/, "") || "post";
}

export {readingMinutes} from "@/lib/site-text";

/** Landing-page data. Errors return empty lists so the page still renders. */
export async function siteContent() {
  try {
    const s = db();
    const [coach, posts, stories] = await Promise.all([
      s`select coach_name, headline, bio, about, photo_data is not null as has_photo, story_data is not null as has_story_photo, extract(epoch from updated_at)::bigint as v from ella.site_profile where id`,
      s`select id, slug, title, excerpt, category, body, published_at, cover_data is not null as has_cover, extract(epoch from updated_at)::bigint as v from ella.blog_posts where published_at is not null and published_at <= now() order by published_at desc limit 3`,
      s`select id, name, context, quote from ella.testimonials where status='Approved' order by featured desc, created_at desc limit 8`,
    ]);
    return {coach: coach[0]?.bio ? coach[0] : null, about: mergeAbout(coach[0]?.about), storyPhoto: coach[0]?.has_story_photo ? "/api/site/story-photo?v=" + coach[0].v : null, posts, stories};
  } catch {
    return {coach: null, about: mergeAbout(null), storyPhoto: null, posts: [], stories: []};
  }
}
