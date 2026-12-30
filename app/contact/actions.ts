"use server";
import {headers} from "next/headers";
import {auth} from "@/lib/auth/server";
import {field} from "@/lib/programs";
import {parseImage} from "@/lib/site";
import {Say, tell} from "@/lib/say";
import {claim, release, sendContactEmail} from "@/lib/contact";
import {CONTACT_INBOX, TOPICS} from "@/lib/contact-topics";

const line = (f: FormData, k: string, max: number) => field(f, k, max).replace(/\s+/g, " ");

/** Open to everyone, signed in or not. */
export async function sendMessage(f: FormData) {
  return tell(async () => {
    // Only robots fill in the hidden box. They are told it worked.
    if (f.get("website")) return;
    const name = line(f, "name", 80), email = line(f, "email", 200), phone = line(f, "phone", 30), message = field(f, "message", 4000);
    const topic = TOPICS.find(t => t === f.get("topic")) || TOPICS[0];
    if (!name) throw new Say("Please add your name.");
    if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(email)) throw new Say("Please check your email address, so we can reply.");
    if (message.length < 5) throw new Say("Please write your message.");
    const photo = parseImage(f.get("photo"), 900000);
    if (f.get("photo") && !photo) throw new Say("That picture couldn't be used. Try another one, or remove it and send your message without it.");
    const h = await headers(), ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    const [id, session] = await Promise.all([claim(ip, email), auth.getSession().catch(() => ({data: null}))]);
    if (!id) throw new Say(`We've had several messages in a short time. Please try again in an hour, or write to ${CONTACT_INBOX}.`);
    if (!(await sendContactEmail(id, {name, email, phone, topic, message, photo, account: session.data?.user?.email || null}))) {
      await release(id).catch(() => {});
      throw new Say(`Your message couldn't be sent. Please try again, or write to ${CONTACT_INBOX}. What you typed is still here.`);
    }
  });
}
