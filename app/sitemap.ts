import type {MetadataRoute} from "next";
import {db} from "@/lib/programs";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const at = (p: string) => ({url: "https://ellalife.org" + p});
  let live: MetadataRoute.Sitemap = [];
  try {
    const s = db();
    const [programs, posts, products] = await Promise.all([
      s`select id from ella.programs where published`,
      s`select slug, updated_at from ella.blog_posts where published_at is not null and published_at <= now()`,
      s`select id, updated_at from ella.products where status = 'Published'`,
    ]);
    live = [...programs.map(p => at("/programs/" + p.id)), ...posts.map(p => ({...at("/blog/" + p.slug), lastModified: new Date(p.updated_at)})), ...products.map(p => ({...at("/shop/" + p.id), lastModified: new Date(p.updated_at)}))];
  } catch {}
  return [...["/", "/about", "/contact", "/programs", "/shop", "/blog", "/letters", "/terms", "/privacy"].map(at), ...live];
}
