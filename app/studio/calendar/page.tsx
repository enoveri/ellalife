import { enabled } from "@/lib/google-oauth";
import { syncGoogle } from "@/lib/google-calendar";
import type { Busy } from "@/lib/google-busy";
import { GoogleConnection } from "@/components/google-connection";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/programs";
import { StudioCalendar } from "@/components/studio-calendar";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function Calendar({
  searchParams,
}: {
  searchParams: Promise<{ conflict?: string; google?: string }>;
}) {
  const u = await requireAdmin(),
    sql = db();
  const status = (await searchParams).google;
  const result = new Map([
    ["connected", "Google Calendar connected. Your busy times are now synced."],
    ["cancelled", "Connection cancelled. No changes were made."],
    ["already", "A calendar is already connected."],
    ["expired", "The connection request expired. Please try again."],
    [
      "error",
      "Could not connect Google Calendar. Check Calendar access and try again.",
    ],
    ["setup", "Google Calendar setup is pending."],
  ]).get(status || "");
  await syncGoogle();
  const [rows, [profile], [google]] = await Promise.all([
    sql`
 select s.id,s.starts_at,s.ends_at,s.venue,'Open' as kind,null as href,s.meeting_url from ella.coaching_slots s where s.ends_at>now()
 union all select a.id,a.starts_at,a.ends_at,concat_ws(' · ',p.display_name,a.venue),a.status,'/studio/consultations/'||c.id,null from ella.consultation_appointments a join ella.goal_consultations c on c.id=a.consultation_id left join ella.profiles p on p.user_id=c.user_id where a.status<>'Cancelled' and a.ends_at>now()-interval '90 days'
 union all select id,starts_at,ends_at,title,'Programme','/studio/programs/'||program_id,null from ella.program_sessions where cancelled_at is null and ends_at>now()-interval '90 days'
 order by starts_at`,
    sql`select meeting_url from ella.profiles where user_id=${u.id}::uuid`,
    sql`select owner_id,busy,ignored,failed,synced_at from ella.google_schedule where id`,
  ]);
  const owner = google?.owner_id === u.id;
  const imported = ((google?.busy as Busy[]) || []).map((b) => ({
    id: b.key,
    start: b.start,
    end: b.end,
    kind: "Google",
    venue: "Google Calendar",
    href: "#g-" + b.key,
    ignored: google.ignored.includes(b.key),
    canEdit: owner,
  }));
  const slots = rows.map((r) => ({
    id: String(r.id),
    start: new Date(r.starts_at).toISOString(),
    end: new Date(r.ends_at).toISOString(),
    venue: String(r.venue),
    kind: String(r.kind),
    meeting: r.meeting_url || "",
    href: r.href || undefined,
  }));
  return (
    <section className="mx-auto max-w-6xl space-y-5 px-5 py-8">
      <p className="ui-eyebrow">Ella Studio · One-on-one sessions</p>
      <h1 className="font-display text-4xl">Stella’s calendar</h1>
      <p>
        Choose a day, then select a time to publish or edit it.{" "}
        <Link className="ui-link" href="/studio/profile#calendar">
          Send Ella appointments to your calendar
        </Link>
      </p>
      {(await searchParams).conflict && (
        <p role="alert">
          That time is already reserved. Choose a different time for your
          proposal.
        </p>
      )}
      <Link className="ui-link" href="/studio/pricing#consultation">
        Edit consultation pricing
      </Link>
      {result && (
        <p role="status" className="ui-card p-4">
          {result}
        </p>
      )}
      <GoogleConnection
        configured={enabled()}
        connected={!!google}
        owner={owner}
        failed={!!google?.failed}
        synced={
          google
            ? new Date(google.synced_at).toLocaleString("en-GB", {
                timeZone: "Africa/Kampala",
              })
            : ""
        }
      />
      <StudioCalendar
        slots={[...slots, ...imported].sort((a, b) =>
          a.start.localeCompare(b.start),
        )}
        meeting={profile?.meeting_url || ""}
        today={new Date(Date.now() + 10800000).toISOString().slice(0, 10)}
      />
    </section>
  );
}
