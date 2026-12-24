// Where to go after signing in, so a link from an email or a share still opens the right page.
// Safe to use in the browser and on the server.
const SITE = "https://ellalife.org";
export const CONTINUE = "/customer/continue";
/** Remembers the page while someone is away signing in with Google. */
export const NEXT_COOKIE = "ella-next";

/** A page on this site that is fine to open after sign-in, or "" for anything else. */
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || value.length > 600 || !/^\/(?![/\\])/.test(value)) return "";
  let url: URL;
  try { url = new URL(value, SITE); } catch { return ""; }
  if (url.origin !== SITE) return "";
  const p = url.pathname;
  if (p === CONTINUE) { const inner = url.searchParams.get("next"); return inner && !inner.startsWith(CONTINUE) ? safeNext(inner) : ""; }
  if (p.startsWith("//") || /^\/(auth|onboarding|account|emails)(\/|$)/.test(p)) return "";
  if (p.startsWith("/api/") && !p.startsWith("/api/program-resource/")) return "";
  url.searchParams.delete("_rsc");
  url.searchParams.delete("neon_auth_session_verifier");
  return p + url.search + url.hash;
}

/** Adds the page to return to, e.g. withNext("/auth", "/customer/journal"). */
export function withNext(path: string, next: unknown): string {
  const to = safeNext(next);
  return to ? path + "?next=" + encodeURIComponent(to) : path;
}

/** In the browser: the page the sign-in screen was asked to return to. A "#section" survives redirects. */
export function nextFromLocation(): string {
  const next = safeNext(new URLSearchParams(location.search).get("next"));
  return next && !next.includes("#") && location.hash.length > 1 ? safeNext(next + location.hash) : next;
}
