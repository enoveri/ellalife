import "server-only";
import { db } from "@/lib/programs";
import { after } from "next/server";
const origin = "https://ellalife.org";
const esc = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export function scheduleSeries(user: string) {
  after(async () => {
    try {
      await processSeries(user);
    } catch {
      console.error("Email sequence deferred to scheduler");
    }
  });
}
export async function processSeries(user: string | null = null) {
  const sql = db(),
    key = process.env.RESEND_API_KEY,
    from = process.env.EMAIL_FROM;
  if (!key || !from) return { configured: false };
  const auth = { Authorization: "Bearer " + key };
  await sql`insert into ella.email_jobs(series_id,user_id,step_id,subject,body,label,path)
select e.series_id,e.user_id,n.id,replace(n.subject,'{name}',coalesce(e.display_name,'there')),replace(n.body,'{name}',coalesce(e.display_name,'there')),n.label,n.path
from ella.series_eligible e join ella.email_series s on s.id=e.series_id
cross join lateral(select t.* from ella.email_steps t where t.series_id=e.series_id
and not exists(select 1 from ella.email_jobs j where j.step_id=t.id and j.user_id=e.user_id)
and not (s.welcome and exists(select 1 from ella.course_delivery d where d.program_id=s.program_id and d.user_id=e.user_id and d.channel='email' and d.event_key like 'letter%' and d.subject=t.subject))
order by day limit 1)n
where (${user}::uuid is null or e.user_id=${user}::uuid)
and e.started+(n.day-1)*interval '24 hours'<=now()
and not exists(select 1 from ella.email_jobs j where j.series_id=e.series_id and j.user_id=e.user_id and (j.state in ('Sending','Queued','Retry','Failed','failed','bounced','complained','suppressed') or j.accepted>now()-interval '23 hours'))
on conflict do nothing`;
  const jobs =
    await sql`with locked as (select j.id from ella.email_jobs j join ella.series_eligible e using(user_id,series_id) where (${user}::uuid is null or j.user_id=${user}::uuid) and j.state in ('Queued','Sending','Retry') and j.due<=now() order by j.due limit 12 for update of j skip locked)
update ella.email_jobs j set attempts=attempts+1,state='Sending',due=now()+interval '5 minutes' from locked where j.id=locked.id returning j.*`;
  const start = Date.now();
  for (const j of jobs) {
    if (Date.now() - start > 17000) break;
    const [recipient] =
      await sql`select email,token from ella.series_sending where id=${j.id}`;
    if (!recipient) continue;
    let ok = false;
    let reason = "Connection interrupted";
    try {
      if (
        Date.now() - new Date(j.created_at).getTime() > 23 * 3600000 &&
        j.attempts > 1
      ) {
        await sql`update ella.email_jobs set state='Failed',detail='Check provider before retrying' where id=${j.id}`;
        continue;
      }
      const url = origin + "/emails/go/" + j.id,
        stop = origin + "/emails/stop/" + recipient.token;
      const html =
        '<div style="background:#faf2eb;padding:24px 12px;color:#472c29"><div style="max-width:540px;margin:auto;background:#fffdf9;border-radius:24px;padding:28px;font:17px/1.65 Georgia"><div style="font-size:38px;color:#a35338">ella.</div><h2 style="color:#83364c;line-height:1.25">' +
        esc(j.subject) +
        "</h2>" +
        esc(j.body).replaceAll("\n", "<br>") +
        '<p><a style="display:inline-block;background:#84394d;color:white;padding:12px 18px;border-radius:28px;text-decoration:none" href="' +
        url +
        '">' +
        esc(j.label) +
        '</a></p><hr><small>You subscribed to this series on Ella Life. <a href="' +
        stop +
        '">Unsubscribe</a> · <a href="' +
        origin +
        '/customer/emails">Preferences</a></small></div></div>';
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          ...auth,
          "Content-Type": "application/json",
          "Idempotency-Key": "series-" + j.id,
        },
        body: JSON.stringify({
          from,
          to: [recipient.email],
          subject: j.subject,
          html,
          text:
            j.body + "\n\n" + j.label + " " + url + "\n\nUnsubscribe " + stop,
          headers: {
            "List-Unsubscribe": "<" + stop + ">",
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        }),
        signal: AbortSignal.timeout(4500),
      });
      if (response.ok) {
        const { id } = await response.json();
        await sql`update ella.email_jobs set state='Accepted',accepted=now(),provider=${id},detail=null where id=${j.id} and attempts=${j.attempts}`;
        ok = true;
      } else reason = "Mail service HTTP " + response.status;
    } catch {}
    if (!ok)
      await sql`update ella.email_jobs set state=case when attempts>=4 then 'Failed' else 'Retry' end,detail=${reason},due=now()+interval '15 minutes'*attempts where id=${j.id} and attempts=${j.attempts} and state='Sending'`;
    await new Promise((r) => setTimeout(r, 540));
  }
  if (!user && Date.now() - start < 12000) {
    const checks =
      await sql`select id,provider from ella.email_jobs where state in ('Accepted','sent','delivery_delayed','queued') and accepted>now()-interval '3 days' and (checked is null or checked<now()-interval '1 hour') order by checked nulls first limit 6`;
    for (const j of checks) {
      try {
        const r = await fetch(
          "https://api.resend.com/emails/" + encodeURIComponent(j.provider),
          {
            headers: auth,
            cache: "no-store",
            signal: AbortSignal.timeout(2000),
          },
        );
        if (!r.ok) break;
        const event = (await r.json()).last_event;
        if (typeof event === "string")
          await sql`update ella.email_jobs set checked=now(),state=${event} where id=${j.id}`;
      } catch {
        break;
      }
      await new Promise((r) => setTimeout(r, 540));
    }
  }
  return { claimed: jobs.length };
}
