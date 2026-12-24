import type {Metadata} from "next";

/** Pages are hidden from search engines unless they use this. Only for pages anyone may read. */
export function listed(path: string, title: string, description: string): Metadata {
  const home = path === "/";
  return {
    title: home ? {absolute: title} : title, description, alternates: {canonical: path}, robots: {index: true, follow: true},
    openGraph: {title, description, url: path, type: "website", siteName: "Ella Life", images: [{url: "/photos/share.jpg?v=2", width: 1200, height: 630, alt: "Ella Life"}]},
    twitter: {card: "summary_large_image", title, description, images: ["/photos/share.jpg?v=2"]},
  };
}
