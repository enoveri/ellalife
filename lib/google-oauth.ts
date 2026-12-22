import "server-only";
import { createHash } from "node:crypto";
import type { Busy } from "./google-busy";
export const callback = "https://ellalife.org/api/google-calendar/callback";
export const scope = "https://www.googleapis.com/auth/calendar.freebusy";
export const enabled = () =>
  Boolean(
    process.env.GOOGLE_CALENDAR_CLIENT_ID &&
    process.env.GOOGLE_CALENDAR_CLIENT_SECRET,
  );

export function consent(state: string, verifier: string) {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CALENDAR_CLIENT_ID!,
    redirect_uri: callback,
    response_type: "code",
    scope,
    access_type: "offline",
    prompt: "select_account consent",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  });
  return "https://accounts.google.com/o/oauth2/v2/auth?" + params;
}
async function token(fields: Record<string, string>) {
  if (!enabled()) throw Error("Calendar not configured");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CALENDAR_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CALENDAR_CLIENT_SECRET!,
      ...fields,
    }),
  });
  if (!response.ok) throw Error("Google authorization failed");
  const data = await response.json();
  if (!data.access_token) throw Error("No calendar access");
  return data;
}
export async function exchange(code: string, verifier: string) {
  const grant = await token({
    code,
    code_verifier: verifier,
    redirect_uri: callback,
    grant_type: "authorization_code",
  });
  if (!grant.refresh_token) throw Error("Offline access required");
  const busy = await readBusy(grant.access_token);
  return { busy, refresh: String(grant.refresh_token) };
}
export async function refreshCalendar(refresh: string) {
  const grant = await token({
    refresh_token: refresh,
    grant_type: "refresh_token",
  });
  return readBusy(grant.access_token);
}
async function readBusy(access: string): Promise<Busy[]> {
  const now = Date.now(),
    day = 86400000;
  const response = await fetch(
    "https://www.googleapis.com/calendar/v3/freeBusy",
    {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: "Bearer " + access,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        timeMin: new Date(Math.floor(now / day) * day - day).toISOString(),
        timeMax: new Date(now + 366 * day).toISOString(),
        items: [{ id: "primary" }],
      }),
    },
  );
  if (!response.ok) throw Error("Calendar API unavailable");
  const data = await response.json(),
    cal = data.calendars?.primary;
  if (!Array.isArray(cal?.busy) || cal.errors?.length)
    throw Error("Calendar unavailable");
  return cal.busy
    .map((period: { start: string; end: string }) => {
      const start = new Date(period.start).toISOString(),
        end = new Date(period.end).toISOString();
      if (end <= start) throw Error("Invalid busy time");
      const key = createHash("sha256")
        .update("google-freebusy:" + start + "/" + end)
        .digest("hex");
      return { key, start, end };
    })
    .filter((p: Busy) => Date.parse(p.end) > now);
}
