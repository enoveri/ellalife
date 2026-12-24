import {getAccountEntry} from "@/lib/auth/entry";
import {NEXT_COOKIE, safeNext, withNext} from "@/lib/auth/next";
import {NextRequest, NextResponse} from "next/server";
export const dynamic = "force-dynamic";

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** A download has no page of its own, so show one that starts it. */
const download = (file: string, home: string) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="1;url=${escape(file)}"><title>Your download | Ella</title>
<body style="margin:0;background:#FFF2EC;color:#452C29;font-family:Georgia,serif"><main style="max-width:420px;margin:14vh auto 0;padding:28px;text-align:center"><img src="/brand/ella-logo.svg" alt="Ella Life" width="112" height="58"><h1 style="font-weight:400;font-size:32px;line-height:1.15;margin:28px 0 10px">Your download is starting</h1><p style="font:15px/1.6 system-ui,sans-serif;color:#785C58">If nothing happens, use the button below.</p><p><a href="${escape(file)}" style="display:inline-block;background:#9D4455;color:#fff;text-decoration:none;font:600 15px system-ui,sans-serif;padding:14px 26px;border-radius:999px">Download</a></p><p><a href="${escape(home)}" style="font:600 14px system-ui,sans-serif;color:#9D4455">Go to Ella</a></p></main></body></html>`;

/** Every sign-in lands here, then goes to the page the person first asked for. proxy.ts requires sign-in. */
export async function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next")) || safeNext(req.cookies.get(NEXT_COOKIE)?.value);
  let to = "/customer";
  let html = "";
  try {
    const entry = await getAccountEntry();
    if (!entry) to = withNext("/auth", next);
    else if (entry.needsOnboarding) to = withNext(entry.nextPath, next);
    else if (next.startsWith("/api/")) html = download(next, entry.nextPath);
    else to = next || entry.nextPath;
  } catch { /* My space explains any problem with the account */ }
  const res = html
    ? new NextResponse(html, {headers: {"Content-Type": "text/html; charset=utf-8"}})
    : new NextResponse(null, {status: 303, headers: {Location: to}});
  res.headers.set("Cache-Control", "private, no-store");
  if (req.cookies.has(NEXT_COOKIE)) res.cookies.delete(NEXT_COOKIE);
  return res;
}
