import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/programs";
import { StudioCalendar } from "@/components/studio-calendar";
import Link from "next/link";
export const dynamic = "force-dynamic";
export default async function Calendar({
  searchParams,
}: {
  searchParams: Promise<{ conflict?: string }>;
}) {
  const u = await requireAdmin(),
    sql = db();
  const [rows, [profile]] = await Promise.all([
    sql`
 select s.id,s.starts_at,s.ends_at,s.venue,'Open' as kind,null as href from ella.coaching_slots s where s.ends_at>now()
 union all select a.id,a.starts_at,a.ends_at,concat_ws(' · ',p.display_name,a.venue),a.status,'/studio/consultations/'||c.id from ella.consultation_appointments a join ella.goal_consultations c on c.id=a.consultation_id left join ella.profiles p on p.user_id=c.user_id where a.status<>'Cancelled' and a.ends_at>now()-interval '90 days'
 union all select id,starts_at,ends_at,title,'Programme','/studio/programs/'||program_id from ella.program_sessions where cancelled_at is null and ends_at>now()-interval '90 days'
 order by starts_at`,
    sql`select meeting_url from ella.profiles where user_id=${u.id}::uuid`,
  ]);
  const slots = rows.map((r) => ({
    id: String(r.id),
    start: new Date(r.starts_at).toISOString(),
    end: new Date(r.ends_at).toISOString(),
    venue: String(r.venue),
    kind: String(r.kind),
    href: r.href || undefined,
  }));
  return (
    <section className="mx-auto max-w-6xl space-y-5 px-5 py-8">
      <p className="ui-eyebrow">Ella Studio · One-on-one sessions</p>
      <h1 className="font-display text-4xl">Stella’s calendar</h1>
      <p>
        Publish the times learners can book. Reservations appear here
        automatically. The admin who publishes a slot receives the appointment
        in their{" "}
        <Link className="ui-link" href="/studio/profile#calendar">
          calendar feed
        </Link>
        .
      </p>
      {(await searchParams).conflict && (
        <p role="alert">
          That time is already reserved. Choose a different time for your
          proposal.
        </p>
      )}
      <Link className="ui-link" href="/studio/pricing#consultation">Edit consultation pricing</Link><StudioCalendar
        slots={slots}
        meeting={profile?.meeting_url || ""}
        today={new Date(Date.now() + 10800000).toISOString().slice(0, 10)}
      />
    </section>
  );
}
