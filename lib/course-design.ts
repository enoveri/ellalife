export const categories = [
  "Wellbeing",
  "Business & leadership",
  "Money & finance",
  "Relationships",
  "Creativity",
  "Productivity",
  "Personal growth",
  "Home & lifestyle",
  "Vision & journaling",
];
export function art(p: Record<string, any>) {
  return p.art_id
    ? "/api/course-art/" + p.id + "?v=" + p.design_version
    : "/course-art/" + (p.category ?? 6) + ".webp";
}
export function pace(p: Record<string, any>) {
  return p.self_paced
    ? "Self-paced"
    : p.duration_days + (p.duration_days === 1 ? " day" : " days");
}
export function ugx(n: number) {
  return n ? "UGX " + Number(n).toLocaleString("en-US") : "Free";
}

// Keep the URL sent by native share and the Open Graph identifier in sync.
export function programmeLinks(id: string, version: string) {
  const origin = "https://ellalife.org";
  const canonical = origin + "/programs/" + id;
  return {
    canonical,
    url: canonical + "?share=" + version,
    image: origin + "/api/course-art/" + id + "." + version + ".jpg",
  };
}
