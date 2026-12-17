import {member,db,date} from "@/lib/programs";import {submitStory} from "./actions";import {Quote,CheckCircle2} from "lucide-react";export const dynamic="force-dynamic";
const label="block text-[13px] font-semibold text-[#785c58]";
const shown:Record<string,string>={Pending:"Waiting for Ella",Approved:"On the website",Hidden:"Not shown"};
export default async function Story({searchParams}:{searchParams:Promise<{sent?:string;error?:string}>}){const u=await member(),q=await searchParams,s=db();
  const [p,mine]=await Promise.all([s`select display_name from ella.profiles where user_id=${u.id}::uuid`,s`select id,quote,status,created_at from ella.testimonials where user_id=${u.id}::uuid order by created_at desc limit 10`]);
  const full=String(p[0]?.display_name||u.name||"").trim(),parts=full.split(/\s+/),short=parts.length>1?parts[0]+" "+parts[parts.length-1].charAt(0)+".":full;
  return <section className="mx-auto max-w-xl space-y-5 px-4 py-5 md:px-8">
    <header className="space-y-1.5"><p className="ui-eyebrow">Share your story</p><h1 className="font-display text-[34px] leading-[1.05]">How has Ella <em className="text-[#9D4455]">helped you?</em></h1><p className="text-[15px] text-[#785c58]">Your words can give someone else the courage to start. Ella reads every story and only shares the ones you agree to.</p></header>
    {q.sent&&<p role="status" className="ui-card-tint flex items-center gap-2 p-3 text-[14px] font-medium text-[#833646]"><CheckCircle2 size={18}/> Thank you! Ella will read your story soon.</p>}
    {q.error&&<p role="alert" className="ui-card-tint p-3 text-[14px] text-[#833646]">{q.error==="limit"?"You've shared a few stories today. Please try again tomorrow.":"Please add your name, your story (at least a sentence) and tick the permission box."}</p>}
    <form action={submitStory} className="ui-card space-y-4 p-4">
      <label className={label}>Your story<textarea name="quote" required minLength={10} maxLength={600} rows={5} placeholder="What changed for you? What would you tell someone thinking of starting?" className="ui-input mt-1.5"/></label>
      <label className={label}>Name to show<input name="name" required maxLength={60} defaultValue={short} className="ui-input mt-1.5"/><span className="mt-1 block font-normal text-[#A08A85]">Use a first name and initial if you prefer.</span></label>
      <label className={label}>About you <span className="font-normal text-[#A08A85]">(optional)</span><input name="context" maxLength={80} placeholder="e.g. Teacher, Kampala · 90-day program" className="ui-input mt-1.5"/></label>
      <label className="flex items-start gap-2.5 text-[13.5px]"><input type="checkbox" name="consent" value="yes" required className="mt-0.5 h-4 w-4 accent-[#9D4455]"/> Ella may show my story and the name above on the Ella website and app.</label>
      <button className="ui-btn w-full">Send my story</button>
    </form>
    {mine.length>0&&<div className="space-y-2"><h2 className="dash-list-title">Your stories</h2><div className="ui-list">{mine.map(t=><div key={t.id} className="ui-row !items-start"><span className="ui-icon"><Quote size={18}/></span><span className="min-w-0 flex-1"><span className="line-clamp-2 text-[14.5px] italic">“{t.quote}”</span><small className="mt-1 flex items-center gap-2 text-[12px] text-[#A08A85]"><span className="ui-status" data-s={t.status==="Pending"?"In review":t.status==="Approved"?"Published":"Closed"}>{shown[t.status]}</span>{date(t.created_at)}</small></span></div>)}</div></div>}
  </section>}
