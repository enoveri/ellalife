import "server-only";
import {createHash} from "node:crypto";
import {db} from "@/lib/programs";
import {escape} from "@/lib/notification-email";
import {CONTACT_INBOX} from "@/lib/contact-topics";

export type Message = {name: string; email: string; phone: string; topic: string; message: string; account: string | null; photo: {mime: string; data: Buffer} | null};

const mark = (kind: string, value: string) => createHash("sha256").update(kind + ":" + value.toLowerCase() + ":" + (process.env.NEON_AUTH_COOKIE_SECRET || "")).digest("hex");

/** Books a place for one message, or returns null when too many came in. Phones here often share one internet address, so that limit is the looser one. */
export async function claim(ip: string, email: string): Promise<string | null> {
  const s = db(), place = mark("ip", ip), sender = mark("email", email);
  const [, rows] = await s.transaction([
    s`delete from ella.contact_sends where created_at < now() - interval '2 days'`,
    s`insert into ella.contact_sends (place, sender)
      select ${place}, ${sender} from (
        select count(*) filter (where place = ${place} and created_at > now() - interval '1 hour') as here,
          count(*) filter (where sender = ${sender} and created_at > now() - interval '1 hour') as them,
          count(*) filter (where created_at > now() - interval '1 day') as today
        from ella.contact_sends) n
      where n.here < 10 and n.them < 4 and n.today < 60 returning id`,
  ]);
  return rows[0]?.id ?? null;
}
/** Gives the place back when the email couldn't be sent, so trying again isn't held against the sender. */
export const release = (id: string) => db()`delete from ella.contact_sends where id = ${id}::uuid`;

export function render(m: Message) {
  const rows: [string, string][] = [["From", m.name], ["Email", m.email], ...(m.phone ? [["Phone", m.phone] as [string, string]] : []), ["About", m.topic],
    ...(m.account && m.account.toLowerCase() !== m.email.toLowerCase() ? [["Member account", m.account] as [string, string]] : [])];
  const note = m.photo ? "A picture is attached." : "";
  const font = "font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6";
  return {
    subject: `Contact form | ${m.topic} · ${m.name}`,
    text: `${rows.map(([k, v]) => k + ": " + v).join("\n")}\n\n${m.message}\n\n${note ? note + "\n\n" : ""}Sent from the contact page on ellalife.org. Reply to this email to answer ${m.name}.`,
    html: `<!doctype html><html><body style="margin:0;background:#FFF2EC;color:#452C29">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF2EC;padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFF9F6;border:1px solid #EBD2CB;border-radius:16px;padding:32px">
<tr><td style="font-family:Georgia,'Times New Roman',serif;font-size:28px;color:#9D4455;padding-bottom:16px">ella.</td></tr>
<tr><td style="font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.3;padding-bottom:14px">New message from ${escape(m.name)}</td></tr>
<tr><td style="padding-bottom:22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #EBD2CB;${font}">${rows.map(([k, v]) => `<tr><td valign="top" width="92" style="padding:9px 12px 9px 0;border-bottom:1px solid #EBD2CB;color:#76504C">${escape(k)}</td><td valign="top" style="padding:9px 0;border-bottom:1px solid #EBD2CB;font-weight:bold">${escape(v)}</td></tr>`).join("")}</table></td></tr>
<tr><td style="${font};white-space:pre-line;padding-bottom:22px">${escape(m.message)}</td></tr>
${note ? `<tr><td style="${font};color:#76504C;padding-bottom:22px">${note}</td></tr>` : ""}
<tr><td style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#76504C">Sent from the contact page on ellalife.org. Reply to this email to answer ${escape(m.name)}.</td></tr>
</table></td></tr></table></body></html>`,
  };
}

/** Sends the message to Ella's inbox. True only when the mail service accepted it. */
export async function sendContactEmail(id: string, m: Message): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) { console.error("Contact email is not set up"); return false; }
  try {
    const result = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {Authorization: "Bearer " + key, "Content-Type": "application/json", "Idempotency-Key": "ella-contact-" + id},
      body: JSON.stringify({from, to: [CONTACT_INBOX], reply_to: m.email, ...render(m), ...(m.photo && {attachments: [{filename: "picture." + m.photo.mime.split("/")[1].replace("jpeg", "jpg"), content: m.photo.data.toString("base64"), content_type: m.photo.mime}]})}),
      signal: AbortSignal.timeout(20000),
    });
    if (!result.ok) console.error("Contact email refused", result.status);
    return result.ok;
  } catch (e) { console.error("Contact email failed", (e as Error).name); return false; }
}
