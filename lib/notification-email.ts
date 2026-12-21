import "server-only";
import {neon} from "@neondatabase/serverless";

const SITE = "https://ellalife.org";

type Row = {notification_id: string; email: string; title: string | null; body: string | null; action_path: string | null};

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Only same-site paths are linked; anything else falls back to the notifications page.
const linkFor = (path: string | null) =>
  SITE + (path && path.startsWith("/") && !path.startsWith("//") ? path : "/notifications");

export function render(row: Row, fallbackTitle: string, course=false,manage?:string,workbook?:string) {
  const title = (row.title || fallbackTitle).slice(0, 120);
  const body = (row.body || "You have a new update in Ella.").slice(0, course?10000:1000);
  const url = linkFor(row.action_path);
  const prefs = manage ? SITE+manage : course && row.action_path?.startsWith("/programs/") ? url.split("#")[0]+"#alerts" : SITE+"/customer/profile";
  const text = `${title}\n\n${body}\n\nOpen in Ella: ${url}${workbook?"\nDownload workbook: "+SITE+workbook:""}\n\nYou receive these emails because email updates are on. Change this in Profile & preferences: ${prefs}`;
  const html = `<!doctype html><html><body style="margin:0;background:#FFF2EC;font-family:Georgia,'Times New Roman',serif;color:#452C29">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF2EC;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFF9F6;border:1px solid #EBD2CB;border-radius:16px;padding:32px">
<tr><td style="font-size:28px;color:#9D4455;padding-bottom:20px">ella.</td></tr>
<tr><td style="font-size:22px;line-height:1.3;padding-bottom:12px">${escape(title)}</td></tr>
<tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#76504C;padding-bottom:24px;white-space:pre-line">${escape(body)}</td></tr>
<tr><td><a href="${escape(url)}" style="display:inline-block;background:#9D4455;color:#ffffff;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:15px;padding:12px 22px;border-radius:999px">${row.action_path?.startsWith("/api/program-resource/")?"Download your Blueprint":"Open in Ella"}</a>${workbook?'<p><a href="'+escape(SITE+workbook)+'">Download your challenge workbook</a></p>':""}</td></tr>
<tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#76504C;padding-top:28px">You receive these emails because email updates are on. <a href="${escape(prefs)}" style="color:#9D4455">Change your preferences</a>.</td></tr>
</table></td></tr></table></body></html>`;
  return {subject: "Ella Life | " + title, text, html};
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
    try {
      const result = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {Authorization: "Bearer " + key, "Content-Type": "application/json", "Idempotency-Key": "ella-notify-" + batch[0]},
        body: JSON.stringify(rows.map(r => ({from, to: [r.email], ...render(r, title)}))),
        signal: AbortSignal.timeout(8000),
      });
      const status = result.ok ? "Sent" : "Failed";
      await s`update ella.community_notifications set email_status=${status} where id=any(${sent}::uuid[])`;
    } catch {}
  }
}

