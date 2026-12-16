import {NextRequest, NextResponse} from "next/server";
import {auth} from "@/lib/auth/server";
import {db} from "@/lib/programs";

export const dynamic = "force-dynamic";
const json = (data: unknown, status = 200) => NextResponse.json(data, {status, headers: {"Cache-Control": "private, no-store"}});

async function userId() {
  const {data} = await auth.getSession();
  return data?.user?.id ?? null;
}

const validEndpoint = (e: unknown): e is string => {
  if (typeof e !== "string" || e.length > 1000) return false;
  try { return new URL(e).protocol === "https:"; } catch { return false; }
};

// Save this device's push subscription for the signed-in member.
export async function POST(req: NextRequest) {
  const uid = await userId();
  if (!uid) return json({error: "Unauthorized"}, 401);
  const body = await req.json().catch(() => null);
  const endpoint = body?.endpoint, p256dh = body?.keys?.p256dh, key = body?.keys?.auth;
  if (!validEndpoint(endpoint) || typeof p256dh !== "string" || typeof key !== "string" || p256dh.length > 200 || key.length > 100)
    return json({error: "Invalid subscription"}, 400);
  const agent = (req.headers.get("user-agent") || "").slice(0, 300);
  await db()`insert into ella.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
    values (${uid}::uuid, ${endpoint}, ${p256dh}, ${key}, ${agent})
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, user_agent = excluded.user_agent`;
  return json({ok: true});
}

// Remove this device's subscription.
export async function DELETE(req: NextRequest) {
  const uid = await userId();
  if (!uid) return json({error: "Unauthorized"}, 401);
  const body = await req.json().catch(() => null);
  if (!validEndpoint(body?.endpoint)) return json({error: "Invalid endpoint"}, 400);
  await db()`delete from ella.push_subscriptions where endpoint = ${body.endpoint} and user_id = ${uid}::uuid`;
  return json({ok: true});
}
