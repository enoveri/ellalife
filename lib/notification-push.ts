import "server-only";
import webpush from "web-push";
import {neon} from "@neondatabase/serverless";

type Sub = {id: string; endpoint: string; p256dh: string; auth: string; title: string; body: string; action_path: string | null};

let configured = false;
function configure() {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  if (!configured) {
    webpush.setVapidDetails("https://ellalife.org", pub, priv);
    configured = true;
  }
  return true;
}

const safePath = (p: string | null) => (p && p.startsWith("/") && !p.startsWith("//") ? p : "/notifications");

// Sends each notification to every device its member has turned push on for.
export async function sendNotificationPush(ids: string[]) {
  if (!ids.length || !configure()) return;
  const s = neon(process.env.DATABASE_URL!);
  const subs = (await s`select ps.id, ps.endpoint, ps.p256dh, ps.auth, n.title, n.body, n.action_path
    from ella.community_notifications n
    join ella.push_subscriptions ps on ps.user_id = n.user_id
    where n.id = any(${ids}::uuid[])
    limit 500`) as Sub[];
  if (!subs.length) return;
  const gone: string[] = [], ok: string[] = [];
  await Promise.allSettled(subs.map(async sub => {
    const payload = JSON.stringify({title: sub.title.slice(0, 120), body: sub.body.slice(0, 240), url: safePath(sub.action_path)});
    try {
      await webpush.sendNotification({endpoint: sub.endpoint, keys: {p256dh: sub.p256dh, auth: sub.auth}}, payload, {TTL: 60 * 60 * 24, timeout: 8000});
      ok.push(sub.id);
    } catch (e) {
      const code = (e as {statusCode?: number}).statusCode;
      if (code === 404 || code === 410) gone.push(sub.id); // device unsubscribed or expired
    }
  }));
  if (gone.length) await s`delete from ella.push_subscriptions where id = any(${gone}::uuid[])`;
  if (ok.length) await s`update ella.push_subscriptions set last_used_at = now() where id = any(${ok}::uuid[])`;
}
