"use client";
import {useEffect, useRef, useState} from "react";
import {CheckCircle2, Send} from "lucide-react";
import {ImageField} from "@/components/image-field";
import {SafeForm} from "@/components/safe-form";
import {TOPICS} from "@/lib/contact-topics";
import {sendMessage} from "@/app/contact/actions";

const label = "block text-[13px] font-semibold text-[#785c58]", optional = <span className="font-normal">(optional)</span>;

export function ContactForm({name, email, phone}: {name: string; email: string; phone: string}) {
  const [sent, setSent] = useState(""), thanks = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sent) { thanks.current?.scrollIntoView({block: "center"}); thanks.current?.focus({preventScroll: true}); } }, [sent]);
  if (sent) return (
    <div ref={thanks} tabIndex={-1} role="status" className="ui-card space-y-4 p-7 text-center outline-none">
      <span className="ui-icon mx-auto !h-14 !w-14"><CheckCircle2 size={26} /></span>
      <h2 className="font-display text-[30px] leading-tight">Thank you. Your message is sent.</h2>
      <p className="text-[15.5px] leading-relaxed text-[#785c58]">We will reply by email to <strong className="[overflow-wrap:anywhere]">{sent}</strong>.</p>
      <button type="button" className="ui-btn-secondary" onClick={() => setSent("")}>Send another message</button>
    </div>
  );
  return (
    <SafeForm
      className="ui-card space-y-4 p-5 md:p-7"
      busyText="Sending…"
      offlineText="Your message couldn't be sent. Check your connection and try again: what you typed is still here."
      action={async f => { const problem = await sendMessage(f); if (!problem) setSent(String(f.get("email") || "").trim()); return problem; }}
    >
      <h2 className="font-display text-[26px] leading-tight">Send us a message</h2>
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className={label}>Your name<input name="name" required maxLength={80} defaultValue={name} autoComplete="name" className="ui-input mt-1.5" /></label>
        <label className={label}>Your email<input name="email" type="email" required maxLength={200} defaultValue={email} autoComplete="email" inputMode="email" className="ui-input mt-1.5" /></label>
        <label className={label}>Phone or WhatsApp {optional}<input name="phone" type="tel" maxLength={30} defaultValue={phone} autoComplete="tel" className="ui-input mt-1.5" /></label>
        <label className={label}>What is it about?<select name="topic" className="ui-input mt-1.5">{TOPICS.map(t => <option key={t}>{t}</option>)}</select></label>
      </div>
      <label className={label}>Your message<textarea name="message" required minLength={5} maxLength={4000} rows={6} className="ui-input mt-1.5" /></label>
      <div><p className={label}>A picture {optional}</p><p className="mb-2 mt-0.5 text-[13px] text-[#785c58]">For example a screenshot, or a photo of your order.</p><ImageField name="photo" max={1600} label="Add a picture" removeName="no_photo" /></div>
      <button className="ui-btn w-full"><Send size={17} /> Send message</button>
    </SafeForm>
  );
}
