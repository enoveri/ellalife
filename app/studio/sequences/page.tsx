import Link from "next/link";
import {
  Mail,
  CalendarDays,
  ArrowUpRight,
  Plus,
  Play,
  Pause,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth/admin";
import { db, uuid, field } from "@/lib/programs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
const root = "/studio/sequences";
function finish(id: string, msg: string): never {
  revalidatePath(root);
  revalidatePath("/customer/emails");
  redirect(root + "?id=" + id + "&message=" + encodeURIComponent(msg));
}
async function edit(f: FormData) {
  "use server";
  await requireAdmin();
  const sql = db(),
    op = f.get("op"),
    title = field(f, "title", 120);
  if (op === "create") {
    const event = field(f, "event", 25);
    if (!title || !["subscribe", "programme", "consultation"].includes(event))
      finish("", "Choose a name and trigger.");
    if (event === "programme" && !f.get("program"))
      finish("", "Choose a programme.");
    const [row] =
      await sql`insert into ella.email_series(title,event,program_id) values(${title},${event},${event === "programme" ? uuid(f.get("program")) : null}) returning id`;
    finish(row.id, "Draft created. Add your first email.");
  }
  const id = uuid(f.get("id")),
    version = Number(f.get("version"));
  if (op === "toggle") {
    const [changed] =
      await sql`update ella.email_series s set live=not live,version=version+1 where id=${id} and version=${version} and (live or (exists(select 1 from ella.email_steps where series_id=s.id) and (program_id is null or exists(select 1 from ella.programs where id=s.program_id and published)))) returning live`;
    finish(
      id,
      !changed
        ? "Check the current version, programme availability and steps."
        : changed.live
          ? "Sequence active"
          : "Sequence paused",
    );
  }
  const day = Number(f.get("day")),
    subject = field(f, "subject", 160),
    body = field(f, "body", 12000),
    label = field(f, "label", 90),
    path = field(f, "path", 500);
  if (
    !Number.isInteger(day) ||
    day < 1 ||
    day > 3650 ||
    !subject ||
    !body ||
    !label ||
    !/^\/(?!\/)[^\\\s]*$/.test(path)
  )
    finish(id, "Check your day, subject, message and Ella link.");
  const step = f.get("step") ? uuid(f.get("step")) : null;
  const [saved] =
    await sql`with locked as (update ella.email_series set version=version+1 where id=${id} and version=${version} and not live and not exists(select 1 from ella.email_steps where series_id=${id} and day=${day} and id is distinct from ${step}::uuid) returning id)
insert into ella.email_steps as t(id,series_id,day,subject,body,label,path) select coalesce(${step}::uuid,gen_random_uuid()),id,${day},${subject},${body},${label},${path} from locked
on conflict(id) do update set day=excluded.day,subject=excluded.subject,body=excluded.body,label=excluded.label,path=excluded.path where t.series_id=excluded.series_id returning id`;
  finish(
    id,
    saved ? "Email saved" : "Check for a duplicate day or a newer edit.",
  );
}
const events: Record<string, string> = {
  subscribe: "Subscription",
  programme: "Programme enrolment",
  consultation: "Completed consultation",
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; message?: string }>;
}) {
  await requireAdmin();
  const q = await searchParams,
    sql = db();
  const [all, programs, clock] = await Promise.all([
    sql`select s.*,p.title programme,(select count(*) from ella.email_members where series_id=s.id and stopped is null) as subscribers from ella.email_series s left join ella.programs p on p.id=s.program_id order by s.welcome desc,s.created_at desc`,
    sql`select id,title from ella.programs where published order by title`,
    sql`select last_run from ella.alert_clock limit 1`,
  ]);
  const current = all.find((s) => s.id === q.id) || all[0];
  if (!current) return null;
  const steps =
    await sql`select t.*,count(j.accepted)::int as accepted,count(*) filter(where j.state in ('delivered','opened','clicked'))::int delivered,count(j.clicked)::int clicks,count(*) filter(where j.state in ('Failed','failed','bounced','complained','suppressed'))::int failed,count(*) filter(where j.state in ('Queued','Retry','Sending'))::int waiting from ella.email_steps t left join ella.email_jobs j on t.id=j.step_id where t.series_id=${current.id} group by t.id order by t.day`;
  const failures =
    await sql`select j.state,j.detail,j.created_at,t.day from ella.email_jobs j join ella.email_steps t on t.id=j.step_id where j.series_id=${current.id} and j.state in ('Retry','Failed','failed','bounced','complained','suppressed') order by j.created_at desc limit 15`;
  const hidden = (
    <>
      <input type="hidden" name="id" value={current.id} />
      <input type="hidden" name="version" value={current.version} />
    </>
  );
  return (
    <main className="mx-auto max-w-6xl p-4 space-y-5">
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#582536] to-[#a04f59] p-7 text-white">
        <Mail
          className="absolute -right-6 -bottom-10 -rotate-12 opacity-10"
          size={215}
        />
        <p className="uppercase tracking-widest text-xs">
          Ella Studio · Communications
        </p>
        <h1 className="font-display text-4xl my-3">Email sequences</h1>
        <p className="text-sm">
          Last scheduler check ·{" "}
          {clock[0]
            ? new Date(clock[0].last_run).toLocaleString("en-GB", {
                timeZone: "Africa/Kampala",
              }) + " EAT"
            : "Pending"}
        </p>
      </header>
      {q.message && (
        <p role="status" className="ui-card p-3">
          {q.message}
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] items-start">
        <aside className="space-y-3">
          <details className="ui-card p-4">
            <summary className="cursor-pointer font-semibold flex gap-2">
              <Plus size={18} /> New sequence
            </summary>
            <form action={edit} className="space-y-3 mt-4">
              <input
                className="ui-input"
                name="title"
                required
                maxLength={120}
                placeholder="Sequence name"
              />
              <label className="block">
                Start on
                <select className="ui-input" name="event">
                  {Object.entries(events).map(([key, value]) => (
                    <option value={key} key={key}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <select
                name="program"
                aria-label="Programme for enrolment trigger"
                className="ui-input"
              >
                <option value="">For enrolment only</option>
                {programs.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
              <button className="ui-btn" name="op" value="create">
                Create draft
              </button>
            </form>
          </details>
          {all.map((s) => (
            <Link
              key={s.id}
              href={root + "?id=" + s.id}
              className={
                "block p-4 rounded-2xl border " +
                (current.id === s.id
                  ? "bg-[#fae5dc] border-[#b16b69]"
                  : "bg-white border-[#ecddd8]")
              }
            >
              <p className="ui-eyebrow">
                {s.live ? "Active" : "Paused"} · {s.subscribers} subscribed
              </p>
              <strong className="block mt-2">{s.title}</strong>
            </Link>
          ))}
          <Link className="ui-link" href="/letters">
            Shareable signup page <ArrowUpRight size={15} />
          </Link>
        </aside>
        <section
          key={current.id + ":" + current.version}
          className="space-y-4 min-w-0"
        >
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div>
              <p className="ui-eyebrow">
                {events[current.event]}{" "}
                {current.event === "programme" && "· " + current.programme}
              </p>
              <h2 className="font-display text-3xl">{current.title}</h2>
            </div>
            <form action={edit}>
              {hidden}
              <button
                name="op"
                value="toggle"
                disabled={!current.live && !steps.length}
                className={current.live ? "ui-btn-secondary" : "ui-btn"}
              >
                {current.live ? (
                  <>
                    <Pause size={16} /> Pause to edit
                  </>
                ) : (
                  <>
                    <Play size={16} /> Activate
                  </>
                )}
              </button>
            </form>
          </div>
          <p className="text-sm">
            Members opt in once. Day 1 starts at subscription or the next
            matching event.{" "}
            {current.event === "consultation" &&
              "Completion includes a finished session or a closed case."}{" "}
            Pausing stops sending. Saved edits apply to emails that haven’t been
            queued.
          </p>
          <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
            {["accepted", "delivered", "clicks", "waiting", "failed"].map(
              (k) => (
                <div key={k} className="ui-card p-3">
                  <strong className="text-2xl">
                    {steps.reduce((n, t) => n + t[k], 0)}
                  </strong>
                  <p className="text-xs capitalize">{k}</p>
                </div>
              ),
            )}
          </div>
          <p className="text-xs">
            Accepted by the mail service · Delivered when confirmed · Clicks
            count messages with a link visit, including automated checks.
          </p>
          {failures.map((j, i) => (
            <p key={i} className="text-sm text-[#953943]">
              Day {j.day} · {j.state} · {j.detail || "Check sender activity"}
            </p>
          ))}
          {[...steps, ...(current.live ? [] : [null])].map((t) => (
            <details key={t?.id || "new"} className="ui-card p-4" open={!t}>
              <summary className="cursor-pointer flex gap-3 items-start">
                <span className="rounded-xl p-3 bg-[#f8e7de] text-[#84394d]">
                  {t ? <CalendarDays size={19} /> : <Plus size={19} />}
                </span>
                <span>
                  <span className="ui-eyebrow">
                    {t
                      ? "Day " +
                        t.day +
                        " · " +
                        t.delivered +
                        " delivered · " +
                        t.clicks +
                        " clicks"
                      : "Add email"}
                  </span>
                  <strong className="block">
                    {t?.subject || "Write your next letter"}
                  </strong>
                </span>
              </summary>
              {current.live && t ? (
                <article className="mt-4 bg-[#fff8ee] rounded-2xl p-5">
                  <p className="whitespace-pre-wrap break-words">{t.body}</p>
                  <Link className="ui-btn mt-4" href={t.path}>
                    {t.label}
                  </Link>
                </article>
              ) : (
                <form action={edit} className="space-y-3 mt-4">
                  {hidden}
                  <input type="hidden" name="step" value={t?.id || ""} />
                  <label className="block">
                    Day{" "}
                    <input
                      className="ui-input"
                      type="number"
                      name="day"
                      min={1}
                      max={3650}
                      required
                      defaultValue={t?.day || (steps.at(-1)?.day || 0) + 1}
                    />
                  </label>
                  <label className="block">
                    Subject
                    <input
                      className="ui-input"
                      name="subject"
                      maxLength={160}
                      required
                      defaultValue={t?.subject}
                    />
                  </label>
                  <label className="block">
                    Message · use {"{name}"} for the member’s name
                    <textarea
                      className="ui-input"
                      rows={12}
                      name="body"
                      required
                      maxLength={12000}
                      defaultValue={t?.body}
                    />
                  </label>
                  <label className="block">
                    Button label
                    <input
                      className="ui-input"
                      name="label"
                      required
                      maxLength={90}
                      defaultValue={t?.label || "Open Ella"}
                    />
                  </label>
                  <label className="block">
                    Ella page path
                    <input
                      className="ui-input"
                      name="path"
                      required
                      maxLength={500}
                      defaultValue={t?.path || "/customer"}
                    />
                  </label>
                  <button className="ui-btn" name="op" value="save">
                    Save email
                  </button>
                </form>
              )}
            </details>
          ))}
        </section>
      </div>
    </main>
  );
}
