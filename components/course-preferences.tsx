import {scheduleSeries} from "@/lib/email-series";
import { db, member, uuid } from "@/lib/programs";
import { scheduleAlerts } from "@/lib/course-alerts";
import { revalidatePath } from "next/cache";
async function update(f: FormData) {
  "use server";
  const user = await member(),
    id = uuid(f.get("program"));
  if (f.has("global") && f.has("mail"))
    await db()`update ella.profiles set community_email_notifications=true where user_id=${user.id} and exists(select 1 from ella.programs where id=${id} and published)`;
  await db()`insert into ella.course_preferences as c(program_id,user_id,inbox,push,mail,subscribed)
 select id,${user.id}::uuid,${f.has("inbox")}::boolean,${f.has("push")}::boolean,${f.has("mail")}::boolean,case when ${f.has("letter") && f.has("mail")} and alert_rules ? 'letter1' then now() end from ella.programs where id=${id} and published
 on conflict(program_id,user_id) do update set inbox=excluded.inbox,push=excluded.push,mail=excluded.mail,subscribed=case when excluded.subscribed is not null then coalesce(c.subscribed,excluded.subscribed) end`;
  scheduleAlerts(id);if(f.has("letter")&&f.has("mail"))scheduleSeries(user.id);
  revalidatePath("/programs/" + id);
}
export async function Preferences({
  id,
  user,
  letters,
}: {
  id: string;
  user: string;
  letters: boolean;
}) {
  const [row] =
    await db()`select f.community_email_notifications,c.inbox,c.mail,c.push,c.subscribed from ella.profiles f left join ella.course_preferences c on c.user_id=f.user_id and c.program_id=${id} where f.user_id=${user}`;
  return (
    <details id="alerts" className="ui-card p-4">
      <summary className="cursor-pointer font-semibold">
        Programme notifications{letters ? " and the Ella welcome series" : ""}
      </summary>
      <form action={update} className="mt-4 space-y-3">
        <input type="hidden" name="program" value={id} />
        {["inbox", "push", "mail"].map((k, i) => (
          <label className="block" key={k}>
            <input
              name={k}
              type="checkbox"
              defaultChecked={row?.[k] !== false}
            />{" "}
            {
              ["In-app alerts", "Push on registered devices", "Email updates"][
                i
              ]
            }
          </label>
        ))}
        {!row?.community_email_notifications && (
          <label className="block">
            <input type="checkbox" name="global" /> Also enable programme and
            community emails in my Ella profile
          </label>
        )}
        {letters && (
          <label className="block">
            <input
              type="checkbox"
              name="letter"
              defaultChecked={!!row?.subscribed}
            />{" "}
            Send me Ella’s welcome emails and free Dream Life Blueprint.
            Link clicks are counted. Keep email updates enabled to subscribe. Untick and save to
            unsubscribe.
          </label>
        )}
        <p className="text-sm">
          Email requires a verified address and email updates enabled in{" "}
          <a href="/customer/profile" className="ui-link">
            your profile
          </a>
          .{" "}
          {row?.community_email_notifications
            ? ""
            : "Your profile email updates are off."}
        </p>
        <button className="ui-btn">Save preferences</button>
      </form>
    </details>
  );
}

