import type {Metadata} from "next";
import {redirect} from "next/navigation";
import {MessageCircleHeart, LockKeyhole} from "lucide-react";
import {getAccountEntry} from "@/lib/auth/entry";
import {withNext} from "@/lib/auth/next";
import {askDefaults, askMember} from "@/lib/ask";
import {questionList} from "@/lib/about";
import {siteContent} from "@/lib/site";
import {consultationPrice, cbox, cin, primary} from "@/lib/consultations";
import {Price} from "@/components/course-card";
import {GuidanceFields} from "@/components/guidance-fields";
import {AskForm} from "@/components/ask-draft";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {title: "Ask Ella for guidance"};

/** Where a floating question on the home page leads: the consultation request, already filled in. Members go straight to their own form. */
export default async function Ask({searchParams}: {searchParams: Promise<{q?: string}>}) {
  const [{q}, entry, site, rate] = await Promise.all([searchParams, getAccountEntry(), siteContent(), consultationPrice()]);
  // Only questions Ella has on the site are used, so a link can't put other words in the form.
  const ask = questionList(site.about.questions).find(x => x === q);
  if (!ask) redirect("/");
  const form = askMember(ask), admin = !!entry && (entry.admin || entry.company);
  if (entry && !admin && entry.customerReady) redirect(form);
  const start = askDefaults(ask);
  return (
    <section className="mx-auto max-w-2xl space-y-5 p-5 py-8">
      <div className="flex items-center gap-3">
        <div className="grid size-14 place-items-center rounded-2xl bg-[#F6DAD5] text-[#9D4455]"><MessageCircleHeart size={27} /></div>
        <div><p className="text-xs uppercase tracking-widest text-[#9D4455]">Guided growth</p><h1 className="font-display text-3xl">Ask Ella for guidance</h1></div>
      </div>
      <p className="text-sm text-[#785c58]">We filled this in from the question you tapped. Change anything you like, then send it to Ella.</p>
      {admin && <p role="status" className="ui-card-tint p-3 text-[14px] font-medium text-[#833646]">You're signed in as an admin, so this is a preview of what people see. Only members can send it.</p>}
      <div className={cbox}><strong>Consultation fee</strong> <Price amount={rate.amount} detail />{rate.amount > 0 && <p>Payment details appear in your consultation after you submit your request.</p>}</div>
      <AskForm ask={ask} href={admin ? null : withNext(entry ? entry.nextPath : "/auth", form)} className={cbox}>
        <label className="block text-sm font-medium">What would you like help with?<input className={cin + " mt-1"} name="title" defaultValue={ask} required maxLength={150} /></label>
        <GuidanceFields category={start.category} context={start.context} support={start.support} />
        <button className={primary + " w-full"} disabled={admin}>Continue</button>
        {!admin && <p className="flex items-start gap-2 text-[13px] text-[#785c58]"><LockKeyhole size={15} className="mt-0.5 shrink-0" />Next, sign in or create a free account so Ella can answer you privately. What you wrote is kept, and nothing is sent until you confirm.</p>}
      </AskForm>
    </section>
  );
}
