import { NextRequest, NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/admin";
import { authorizeGoogle } from "@/lib/google-calendar";

export const dynamic = "force-dynamic";
export async function GET(req: NextRequest) {
  const cookie = "__Host-ella-calendar";
  function finish(status: string) {
    const res = NextResponse.redirect(
      "https://ellalife.org/studio/calendar?google=" + status,
      303,
    );
    res.headers.set("Cache-Control", "private, no-store");
    res.headers.set("Referrer-Policy", "no-referrer");
    res.cookies.set(cookie, "", {
      secure: true,
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
    return res;
  }
  const q = req.nextUrl.searchParams;
  try {
    const pending = JSON.parse(req.cookies.get(cookie)?.value || "null");
    if (
      !pending?.verifier ||
      !pending.state ||
      pending.state !== q.get("state")
    )
      return finish("expired");
    const user = await getAdmin();
    if (!user || user.id !== pending.user) return finish("expired");
    const code = q.get("code");
    if (!code || q.has("error")) return finish("cancelled");
    return finish(
      (await authorizeGoogle(user.id, code, pending.verifier))
        ? "connected"
        : "already",
    );
  } catch {
    return finish("error");
  }
}
