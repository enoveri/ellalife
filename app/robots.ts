import type {MetadataRoute} from "next";
// Private pages carry a "noindex" header (vercel.json), which search engines can only see if they may open them.
export default function robots(): MetadataRoute.Robots {
  return {rules: {userAgent: "*", allow: "/", disallow: "/api/"}, sitemap: "https://ellalife.org/sitemap.xml"};
}
