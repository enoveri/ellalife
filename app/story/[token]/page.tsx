import Link from "next/link";import type {Metadata} from "next";import {db} from "@/lib/programs";import {submitInviteStory} from "./actions";import {HeartHandshake,CheckCircle2,ArrowRight} from "lucide-react";
export const dynamic="force-dynamic";
export const metadata:Metadata={title:"Share your story",description:"Tell others how Ella helped you.",robots:{index:false,follow:false}};
const label="block text-[13px] font-semibold text-[#785c58]";
export default async function InviteStory({params,searchParams}:{params:Promise<{token:string}>;searchParams:Promise<{sent?:string;error?:string}>}){
  const {token}=await params,q=await searchParams;
  const inv=/^[A-Za-z0-9_-]{22,64}$/.test(token)?(await db()`select label,single_use,uses,expires_at>now() and revoked_at is null as live,(select coach_name from ella.site_profile where id) as coach from ella.story_invites where token=${token}`.catch(()=>[]))[0]:null;
  const coach=String(inv?.coach||"Ella");
  if(q.sent)return <Shell><span className="ui-icon mx-auto !h-14 !w-14"><CheckCircle2 size={26}/></span><h1 className="font-display text-[32px] leading-tight">Thank you{inv?.single_use&&inv.label?`, ${String(inv.label).split(" ")[0]}`:""}!</h1><p className="text-[15.5px] leading-relaxed text-[#785c58]">Your story means a lot. {coach} will read it before it appears on the website.</p><Link href="/" className="ui-btn w-full">Visit Ella <ArrowRight size={17}/></Link></Shell>;
  const open=inv&&inv.live&&(inv.single_use?Number(inv.uses)===0:true);
  if(!open)return <Shell><span className="ui-icon mx-auto !h-14 !w-14"><HeartHandshake size={26}/></span><h1 className="font-display text-[30px] leading-tight">This link has closed</h1><p className="text-[15px] leading-relaxed text-[#785c58]">{inv?.single_use&&Number(inv.uses)>0?"A story has already been shared with this link. Thank you!":"It may have expired. Ask "+coach+" for a new one if you'd still like to share your story."}</p><Link href="/" className="ui-btn-secondary w-full">Visit Ella</Link></Shell>;
  return <section className="mx-auto max-w-xl space-y-5 px-4 py-5 md:px-8">
    <header className="space-y-1.5 text-center"><span className="ui-icon mx-auto !h-12 !w-12"><HeartHandshake size={22}/></span><p className="ui-eyebrow pt-2">A note from {coach}</p><h1 className="font-display text-[32px] leading-[1.08]">{inv.single_use&&inv.label?<>{String(inv.label).split(" ")[0]}, would you <em className="text-[#9D4455]">share your story?</em></>:<>Would you <em className="text-[#9D4455]">share your story?</em></>}</h1><p className="text-[15px] leading-relaxed text-[#785c58]">A few honest words about your experience can give someone else the courage to start. It takes about a minute.</p></header>
    {q.error&&<p role="alert" className="ui-card-tint p-3 text-[14px] text-[#833646]">Please add your name, a sentence or two, and tick the permission box.</p>}
    <form action={submitInviteStory} className="ui-card space-y-4 p-4">
      <input type="hidden" name="token" value={token}/>
      <div aria-hidden className="absolute -left-[9999px] h-0 overflow-hidden"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
      <label className={label}>Your story<textarea name="quote" required minLength={10} maxLength={600} rows={5} placeholder="What changed for you? What would you tell someone thinking of starting?" className="ui-input mt-1.5"/></label>
      <label className={label}>Name to show<input name="name" required maxLength={60} defaultValue={inv.single_use?String(inv.label||""):""} placeholder="e.g. Grace N." className="ui-input mt-1.5"/><span className="mt-1 block font-normal text-[#A08A85]">A first name and initial is fine.</span></label>
      <label className={label}>About you <span className="font-normal text-[#A08A85]">(optional)</span><input name="context" maxLength={80} placeholder="e.g. Teacher, Kampala · 90-day program" className="ui-input mt-1.5"/></label>
      <label className="flex items-start gap-2.5 text-[13.5px]"><input type="checkbox" name="consent" value="yes" required className="mt-0.5 h-4 w-4 accent-[#9D4455]"/> {coach} may show my story and the name above on the Ella website and app.</label>
      <button className="ui-btn w-full">Send my story</button>
      <p className="text-center text-[12px] text-[#A08A85]">No account needed. Nothing is published until {coach} approves it.</p>
    </form>
  </section>}
function Shell({children}:{children:React.ReactNode}){return <section className="mx-auto max-w-md px-4 py-10"><div className="ui-card space-y-4 p-6 text-center">{children}</div></section>}
