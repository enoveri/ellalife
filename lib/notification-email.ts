import "server-only";
import {neon} from "@neondatabase/serverless";
import {aboutConsultations, type About} from "@/lib/consultation-about";

const SITE = "https://ellalife.org";

type Row = {notification_id: string; email: string; title: string | null; body: string | null; action_path: string | null};

export const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Only same-site paths are linked; anything else falls back to the notifications page.
const linkFor = (path: string | null) =>
  SITE + (path && path.startsWith("/") && !path.startsWith("//") ? path : "/notifications");

export function render(row: Row, fallbackTitle: string, course=false,manage?:string,workbook?:string,about?:About) {
  const title = (row.title || fallbackTitle).slice(0, 120);
  const full = (row.body || "You have a new update in Ella.").slice(0, course?10000:1000);
  // A notice that only names the person and topic would repeat the details below it.
  const body = about && (full.startsWith(about.person + " · ") || full.startsWith(about.topic)) ? "" : full;
  const subject = about?.admin && !title.includes(about.person) ? `${title} · ${about.person}` : title;
  const url = linkFor(row.action_path);
  const prefs = manage ? SITE+manage : course && row.action_path?.startsWith("/programs/") ? url.split("#")[0]+"#alerts" : SITE+"/customer/profile";
  const text = `${title}\n\n${body?body+"\n\n":""}${about?about.rows.map(([k,v])=>k+": "+v).join("\n")+(about.join?"\nJoin online: "+about.join:"")+"\n\n":""}Open in Ella: ${url}${workbook?"\nDownload workbook: "+SITE+workbook:""}\n\nYou receive these emails because email updates are on. Change this in Profile & preferences: ${prefs}`;
  const html = `<!doctype html><html><body style="margin:0;background:#FFF2EC;font-family:Georgia,'Times New Roman',serif;color:#452C29">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF2EC;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFF9F6;border:1px solid #EBD2CB;border-radius:16px;padding:32px">
<tr><td style="font-size:28px;color:#9D4455;padding-bottom:20px">ella.</td></tr>
<tr><td style="font-size:22px;line-height:1.3;padding-bottom:12px">${escape(title)}</td></tr>
${body?`<tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#76504C;padding-bottom:24px;white-space:pre-line">${escape(body)}</td></tr>`:""}
${about?`<tr><td style="padding-bottom:24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #EBD2CB;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5">${about.rows.map(([k,v])=>`<tr><td valign="top" width="74" style="padding:10px 12px 10px 0;border-bottom:1px solid #EBD2CB;color:#76504C">${escape(k)}</td><td valign="top" style="padding:10px 0;border-bottom:1px solid #EBD2CB;color:#452C29;font-weight:bold">${escape(v)}</td></tr>`).join("")}</table>${about.join?`<p style="margin:14px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px"><a href="${escape(about.join)}" style="color:#9D4455">Join the online meeting</a></p>`:""}</td></tr>`:""}
<tr><td><a href="${escape(url)}" style="display:inline-block;background:#9D4455;color:#ffffff;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:15px;padding:12px 22px;border-radius:999px">${row.action_path?.startsWith("/api/program-resource/")?"Download your Blueprint":"Open in Ella"}</a>${workbook?'<p><a href="'+escape(SITE+workbook)+'">Download your challenge workbook</a></p>':""}</td></tr>
<tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#76504C;padding-top:28px">You receive these emails because email updates are on. <a href="${escape(prefs)}" style="color:#9D4455">Change your preferences</a>.</td></tr>
</table></td></tr></table></body></html>`;
  return {subject: "Ella Life | " + subject, text, html};
}

export async function sendNotificationEmails(ids: string[], title: string) {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from || !ids.length) return;
  const s = neon(process.env.DATABASE_URL!);
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    // notification_recipients() applies each member's email preference.
    const rows = (await s`select r.notification_id, r.email, n.title, n.body, n.action_path
      from ella.notification_recipients(${batch}::uuid[]) r
      join ella.community_notifications n on n.id = r.notification_id`) as Row[];
    if (!rows.length) continue;
    const sent = rows.map(r => r.notification_id);
    // The email still goes out if the details can't be read.
    const about = await aboutConsultations(sent).catch(() => {console.error("Consultation email details failed"); return new Map<string, About>()});
    try {
      const result = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {Authorization: "Bearer " + key, "Content-Type": "application/json", "Idempotency-Key": "ella-notify-" + batch[0]},
        body: JSON.stringify(rows.map(r => ({from, to: [r.email], ...render(r, title, false, undefined, undefined, about.get(r.notification_id))}))),
        signal: AbortSignal.timeout(8000),
      });
      const status = result.ok ? "Sent" : "Failed";
      await s`update ella.community_notifications set email_status=${status} where id=any(${sent}::uuid[])`;
    } catch {}
  }
}

