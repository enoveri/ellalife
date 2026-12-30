import Link from "next/link";
import { db, uuid, field } from "@/lib/programs";
import { requireAdmin } from "@/lib/auth/admin";
import { defaults, Rules } from "@/lib/course-plan";
import { revalidatePath } from "next/cache";
import { drain } from "@/lib/course-alerts";
import { notFound } from "next/navigation";
export const dynamic = "force-dynamic";
const route = (id: string) => "/studio/programs/" + id + "/notifications";
async function save(f: FormData) {
  "use server";
  await requireAdmin();
  const id = uuid(f.get("program")),
    key = field(f, "key", 50),
    s = db();
  const [p] = await s`select alert_rules from ella.programs where id=${id}`;
  const rules: Rules = { ...defaults, ...p.alert_rules };
  if (id==="6561d119-fb80-41df-9c41-25dcab8eef9d"&&key.startsWith("letter"))return;
  if (!Object.hasOwn(rules, key)) throw Error("Unknown notification");
  const r = rules[key],
    title = field(f, "title", 150),
    body = field(f, "body", 6000),
    hour = Number(f.get("hour")),
    offset = Number(f.get("offset"));
  if (
    !title ||
    !body ||
    !Number.isInteger(hour) ||
    hour < 0 ||
    hour > 23 ||
    !Number.isInteger(offset) ||
    offset < 0 ||
    offset > 365
  )
    throw Error("Invalid message");
  const channels = (
    key.startsWith("letter") ? ["email"] : ["inbox", "push", "email"]
  ).filter((x) => f.has(x));
  const value = {
    ...r,
    title,
    body,
    channels,
    ...(r.hour !== undefined ? { hour } : {}),
    ...(r.offset !== undefined ? { offset } : {}),
  };
  await s`update ella.programs set alert_rules=alert_rules||${JSON.stringify({ [key]: value })}::jsonb where id=${id}`;
  revalidatePath(route(id));
}
async function retry(f: FormData) {
  "use server";
  await requireAdmin();
  const id = uuid(f.get("program"));
  await db()`update ella.course_delivery set state='Queued',attempts=0,due=now() where id=${uuid(f.get("job"))} and program_id=${id} and state='Failed' and created_at>now()-interval '24 hours'`;
  await drain(id);
  revalidatePath(route(id));
}
const labels: Record<string, string> = {
  welcome: "On enrolment",
  daily: "Daily lesson and affirmation",
  incomplete: "Unfinished lesson",
  evening: "Evening reflection",
  inactive: "After 48 hours away",
  milestone: "Progress · 25%, 50%, 75%",
  complete: "On completion",
  next: "Next day after completion",
  published: "New programme",
  admin: "Admin · new member",
  weekly: "Admin · Monday report",
};
export default async function Centre({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const id = uuid((await params).id),
    s = db();
  const [p] =
    await s`select title,published,alert_rules from ella.programs where id=${id}`;
  if (!p) notFound();
  const [clock] = await s`select last_run from ella.alert_clock`;
  const logs =
    await s`select d.*,f.display_name from ella.course_delivery d left join ella.profiles f on f.user_id=d.user_id where program_id=${id} order by d.created_at desc limit 100`;
  const rules: Rules = { ...defaults, ...p.alert_rules };
  return (
    <section className="mx-auto max-w-3xl space-y-5 p-4 py-8">
      <Link href={"/studio/programs/" + id} className="ui-link">
        ‹ {p.title}
      </Link>
      <h1 className="font-display text-4xl">Notification Centre</h1>
      <p>
        {p.published ? "Live programme" : "Draft · delivery paused"}. Times use
        Kampala time. Day 1 is the day someone joins, and Day 2 is the next day. A custom day
        replaces the daily template. Untick all channels to disable a message.
      </p>
      <p className="text-sm">
        {clock
          ? "Last scheduler check · " +
            new Date(clock.last_run).toLocaleString("en-GB", {
              timeZone: "Africa/Kampala",
            }) +
            " EAT"
          : "Awaiting the first scheduled check."}
      </p>
      <a href="#history" className="ui-link">
        Delivery history ↓
      </a>
      <p className="text-sm">
        Personalise with {"{name}"} and {"{program}"}. Daily lessons also
        support {"{day}, {lesson}, {affirmation}, {action} and {reflection}"}.
      </p>
      <Link href="/studio/sequences" className="ui-link">Manage email sequences →</Link>
{Object.entries(rules).filter(([k])=>id!=="6561d119-fb80-41df-9c41-25dcab8eef9d"||!k.startsWith("letter"))
        .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
        .map(([k, r]) => (
          <details key={k} className="ui-card p-4">
            <summary className="cursor-pointer">
              <strong>
                {labels[k] ||
                  k
                    .replace("letter", "Welcome email ")
                    .replace("day", "Challenge day ")}
              </strong>
              <span className="block text-sm text-[#904557]">
                {r.channels.join(" · ") || "Off"}{" "}
                {r.hour !== undefined
                  ? " · " + String(r.hour).padStart(2, "0") + ":00"
                  : ""}
              </span>
              <span className="block break-words">{r.title}</span>
            </summary>
            <form action={save} className="mt-4 space-y-3">
              <input type="hidden" name="program" value={id} />
              <input type="hidden" name="key" value={k} />
              <label className="block">
                Subject
                <input
                  className="ui-input"
                  name="title"
                  required
                  maxLength={150}
                  defaultValue={r.title}
                />
              </label>
              <label className="block">
                Message
                <textarea
                  className="ui-input"
                  rows={8}
                  maxLength={6000}
                  name="body"
                  required
                  defaultValue={r.body}
                />
              </label>
              {r.offset !== undefined && (
                <label>
                  Days after subscription
                  <input
                    type="number"
                    className="ui-input"
                    min={0}
                    max={365}
                    name="offset"
                    defaultValue={r.offset}
                    required
                  />
                </label>
              )}
              {r.hour !== undefined && (
                <label>
                  Hour in EAT (0–23)
                  <input
                    className="ui-input"
                    type="number"
                    min={0}
                    max={23}
                    name="hour"
                    required
                    defaultValue={r.hour}
                  />
                </label>
              )}
              <div className="flex flex-wrap gap-4">
                {(k.startsWith("letter")
                  ? ["email"]
                  : ["inbox", "push", "email"]
                ).map((x) => (
                  <label key={x}>
                    <input
                      type="checkbox"
                      name={x}
                      defaultChecked={r.channels.includes(x)}
                    />{" "}
                    {x === "inbox" ? "In app" : x}
                  </label>
                ))}
              </div>
              <button className="ui-btn">Save message</button>
            </form>
          </details>
        ))}
      <h2 id="history" className="font-display text-2xl">
        Delivery history
      </h2>
      <p className="text-sm">
        Latest 100 attempts. Accepted means the provider accepted the request.
        Failed deliveries retry up to three times.
      </p>
      {!logs.length && <p>No messages yet.</p>}
      {logs.map((j) => (
        <article key={j.id} className="ui-card break-words p-4">
          <strong>{j.subject}</strong>
          <p>
            {j.display_name} · {j.channel} · {j.state}
          </p>
          <small>
            {new Date(j.created_at).toLocaleString("en-GB", {
              timeZone: "Africa/Kampala",
            })}{" "}
            EAT · {j.attempts} attempts · {j.detail}
          </small>
          {j.state === "Failed" &&
            Date.now() - new Date(j.created_at).valueOf() < 86400000 && (
              <form action={retry}>
                <input type="hidden" name="program" value={id} />
                <input type="hidden" name="job" value={j.id} />
                <button className="ui-link">Retry</button>
              </form>
            )}
        </article>
      ))}
    </section>
  );
}

