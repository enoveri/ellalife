import { db, uuid } from "@/lib/programs";
import { customer } from "@/lib/consultations";
import { scheduleSeries } from "@/lib/email-series";
import { redirect } from "next/navigation";
import Link from "next/link";
async function choose(f: FormData) {
  "use server";
  const u = await customer(),
    id = uuid(f.get("id")),
    join = f.get("mode") === "join",
    sql = db();
  const [s] =
    await sql`select * from ella.email_series where id=${id} and (live or not ${join})`;
  if (!s) return;
  if (join && f.has("global"))
    await sql`update ella.profiles set community_email_notifications=true where user_id=${u.id}`;
  if (s.welcome)
    await sql`insert into ella.course_preferences as p(program_id,user_id,mail,subscribed) values(${s.program_id},${u.id},true,case when ${join} then now() end) on conflict(program_id,user_id) do update set mail=case when ${join} then true else p.mail end,subscribed=case when ${join} then coalesce(p.subscribed,now()) end`;
  else if (join)
    await sql`insert into ella.email_members as m(series_id,user_id,started) values(${id},${u.id},case when ${s.event === "subscribe"} then now() end) on conflict(series_id,user_id) do update set stopped=null`;
  else
    await sql`update ella.email_members set stopped=now() where user_id=${u.id} and series_id=${id}`;
  if (join) scheduleSeries(u.id);
  redirect("/customer/emails?saved=1");
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
}) {
  const u = await customer(),
    sql = db();
  const [p] =
    await sql`select community_email_notifications from ella.profiles where user_id=${u.id}`;
  const rows =
    await sql`select s.*,m.started,m.user_id is not null and m.stopped is null as joined,p.title as programme,(select count(*) from ella.email_steps where series_id=s.id) as total from ella.email_series s left join ella.email_members m on m.series_id=s.id and m.user_id=${u.id} left join ella.programs p on s.program_id=p.id where (s.live and (s.program_id is null or p.published)) or (m.user_id is not null and m.stopped is null) order by welcome desc,s.created_at`;
  return (
    <main className="mx-auto max-w-2xl space-y-5 p-5">
      <Link className="ui-link" href="/customer">
        ← My dashboard
      </Link>
      <h1 className="text-4xl font-display">Letters from Ella</h1>
      <p>
        Choose which series you’d like to receive. You can stop at any time. We
        count link clicks to understand which resources are useful.
      </p>
      {(await searchParams).saved && (
        <p role="status" className="ui-badge">
          Preferences saved
        </p>
      )}
      {rows.map((s) => (
        <form action={choose} key={s.id} className="ui-card p-5 space-y-3">
          <input type="hidden" name="id" value={s.id} />
          <p className="ui-eyebrow">
            {s.total} emails ·{" "}
            {!s.live
              ? "Paused"
              : s.joined
                ? s.started
                  ? "Subscribed"
                  : "Waiting for your next activity"
                : "Available"}
          </p>
          <h2 className="font-display text-2xl">{s.title}</h2>
          <p>
            {s.welcome
              ? "Receive My Dream Life Blueprint, guided reflections and an invitation to Dream Again."
              : s.event === "programme"
                ? "Starts when you next join " + s.programme
                : s.event === "consultation"
                  ? "Starts when your next session is completed or consultation closed."
                  : "Starts when you subscribe."}
          </p>
          {!s.joined && !p?.community_email_notifications && (
            <label className="block">
              <input type="checkbox" required name="global" /> Enable Ella email
              updates, including community and programme emails.
            </label>
          )}
          <button
            name="mode"
            value={s.joined ? "stop" : "join"}
            className={s.joined ? "ui-btn-secondary" : "ui-btn"}
          >
            {s.joined ? "Unsubscribe" : "Subscribe by email"}
          </button>
          {s.welcome && s.joined && (
            <p>
              <a className="ui-link" href="/emails/blueprint">
                Download my Blueprint ↓
              </a>
            </p>
          )}
        </form>
      ))}
      <p className="text-sm">
        Delivery requires a verified address and enabled email preferences.{" "}
        <Link href="/customer/profile" className="ui-link">
          Check profile
        </Link>
      </p>
    </main>
  );
}
