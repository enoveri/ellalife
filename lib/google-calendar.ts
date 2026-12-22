import "server-only";
import { exchange, refreshCalendar } from "./google-oauth";
import { db } from "@/lib/programs";
import { busyPeriods } from "./google-busy";
import { get } from "node:https";
import {
  hkdfSync,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
function key() {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!secret) throw Error("No encryption key");
  return Buffer.from(
    hkdfSync("sha256", secret, "ellalife.org", "google-calendar-ical-v1", 32),
  );
}
function seal(url: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key(), iv);
  return Buffer.concat([
    iv,
    cipher.update(url, "utf8"),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64");
}
function open(value: string) {
  const data = Buffer.from(value, "base64"),
    decipher = createDecipheriv("aes-256-gcm", key(), data.subarray(0, 12));
  decipher.setAuthTag(data.subarray(-16));
  return Buffer.concat([
    decipher.update(data.subarray(12, -16)),
    decipher.final(),
  ]).toString("utf8");
}
async function read(url: string) {
  if (
    url.length > 2048 ||
    !/^https:\/\/calendar\.google\.com\/calendar\/ical\/[a-zA-Z0-9._%+@-]+\/private-[a-zA-Z0-9_-]+\/basic\.ics$/.test(
      url,
    )
  )
    throw Error("Invalid address");
  const text = await new Promise<string>((resolve, reject) => {
    const fail = () => reject(Error("Calendar unavailable"));
    const req = get(url, { signal: AbortSignal.timeout(8000) }, (res) => {
      if (res.statusCode !== 200) {
        res.destroy();
        fail();
        return;
      }
      const chunks: Buffer[] = [];
      let size = 0;
      res.on("error", fail);
      res.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > 8000000) {
          res.destroy();
          fail();
        } else chunks.push(chunk);
      });
      res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    });
    req.on("error", fail);
  });
  return busyPeriods(text);
}
export async function connectGoogle(user: string, url: string) {
  const periods = await read(url);
  const rows =
    await db()`insert into ella.google_schedule(owner_id,source,busy) values(${user}::uuid,${seal(url)},${JSON.stringify(periods)}::jsonb) on conflict(id) do nothing returning id`;
  return !!rows.length;
}
export async function syncGoogle(force = false) {
  const sql = db();
  const [row] =
    await sql`select source,synced_at,failed from ella.google_schedule where id and (${force} or synced_at<now()-interval '3 minutes' or failed)`;
  if (!row) return true;
  try {
    const value = open(row.source);
    const periods = value.startsWith("oauth:")
      ? await refreshCalendar(value.slice(6))
      : await read(value);
    await sql`update ella.google_schedule set busy=${JSON.stringify(periods)}::jsonb,synced_at=now(),failed=false where source=${row.source} and synced_at<=${row.synced_at}::timestamptz+interval '1 millisecond'`;
    return true;
  } catch {
    await sql`update ella.google_schedule set failed=true where source=${row.source} and synced_at<=${row.synced_at}::timestamptz+interval '1 millisecond'`;
    return false;
  }
}

export async function authorizeGoogle(
  user: string,
  code: string,
  verifier: string,
) {
  const { busy, refresh } = await exchange(code, verifier);
  const rows = await db()`insert into ella.google_schedule(owner_id,source,busy)
 values(${user}::uuid,${seal("oauth:" + refresh)},${JSON.stringify(busy)}::jsonb)
 on conflict(id) do update set source=excluded.source,busy=excluded.busy,failed=false,synced_at=now()
 where ella.google_schedule.owner_id=excluded.owner_id and ella.google_schedule.failed returning id`;
  return rows.length === 1;
}
