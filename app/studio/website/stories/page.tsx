import Link from "next/link";import {requireAdmin} from "@/lib/auth/admin";import {db,date} from "@/lib/programs";import {reviewStory,addStory} from "../actions";import {Quote,Star,Plus} from "lucide-react";export const dynamic="force-dynamic";
const label="block text-[13px] font-semibold text-[#785c58]";
function Act({id,action,children,primary}:{id:string;action:string;children:React.ReactNode;primary?:boolean}){return <form action={reviewStory}><input type="hidden" name="id" value={id}/><input type="hidden" name="action" value={action}/><button className={(primary?"ui-btn":"ui-btn-secondary")+" !min-h-9 !px-3.5 !text-[13px]"}>{children}</button></form>}
export default async function Stories({searchParams}:{searchParams:Promise<{added?:string;error?:string}>}){await requireAdmin();const q=await searchParams;
  const rows=await db()`select t.*,p.display_name as member from ella.testimonials t left join ella.profiles p on p.user_id=t.user_id order by (t.status='Pending') desc,(t.status='Approved') desc,t.featured desc,t.created_at desc limit 300`;
  const groups=[["Pending","Waiting for you"],["Approved","On the website"],["Hidden","Hidden"]] as const;
  return <section className="mx-auto max-w-3xl space-y-5 px-4 py-6 md:px-8">
    <Link href="/studio/website" className="ui-link">‹ Website</Link>
    <header className="space-y-1.5"><p className="ui-eyebrow">Social proof</p><h1 className="font-display text-[34px] leading-[1.05]">Member stories</h1><p className="text-[15px] text-[#785c58]">Members can share their story from My space. Nothing appears on the website until you approve it. Starred stories are shown first.</p></header>
    {q.added&&<p role="status" className="ui-card-tint p-3 text-[14px] text-[#833646]">Story added to the website.</p>}
    {q.error&&<p role="alert" className="ui-card-tint p-3 text-[14px] text-[#833646]">Add a name, the story (at least 10 characters) and confirm you have permission.</p>}
    {groups.map(([status,title])=>{const list=rows.filter(r=>r.status===status);if(!list.length)return null;return <div key={status} className="space-y-2"><h2 className="dash-list-title">{title} · {list.length}</h2><div className="space-y-3">{list.map(t=><article key={t.id} className="ui-card space-y-3 p-4">
      <div className="flex items-start gap-3"><span className="ui-icon"><Quote size={18}/></span><div className="min-w-0 flex-1"><p className="whitespace-pre-wrap break-words font-display text-[17px] italic leading-snug">“{t.quote}”</p><p className="mt-2 text-[13.5px] font-semibold">{t.name}{t.context&&<span className="font-normal text-[#785c58]"> · {t.context}</span>}</p><p className="text-[12px] text-[#A08A85]">{t.user_id?`From ${t.member||"a member"} in the app`:"Added in Studio"} · {date(t.created_at)}{t.featured&&" · ★ Starred"}</p></div></div>
      <div className="flex flex-wrap gap-2">{t.status!=="Approved"&&<Act id={t.id} action="approve" primary>Show on website</Act>}{t.status==="Approved"&&<Act id={t.id} action={t.featured?"unfeature":"feature"}><Star size={14}/> {t.featured?"Unstar":"Star"}</Act>}{t.status!=="Hidden"&&<Act id={t.id} action="hide">Hide</Act>}{t.status==="Hidden"&&<Act id={t.id} action="delete">Delete</Act>}</div>
    </article>)}</div></div>})}
    {!rows.length&&<div className="ui-card space-y-2 p-6 text-center"><span className="ui-icon mx-auto"><Quote size={20}/></span><p className="text-[15px] text-[#785c58]">No stories yet. Members can share theirs from My space, or add one you received below.</p></div>}
    <details className="dash-add"><summary><Plus size={17}/> Add a story you received</summary><form action={addStory} className="mt-3 space-y-3">
      <label className={label}>Their name as it should appear<input name="name" required maxLength={60} placeholder="e.g. Grace N." className="ui-input mt-1.5"/></label>
      <label className={label}>Context <span className="font-normal text-[#A08A85]">(optional)</span><input name="context" maxLength={80} placeholder="e.g. 90-day program, Kampala" className="ui-input mt-1.5"/></label>
      <label className={label}>Their words<textarea name="quote" required minLength={10} maxLength={600} rows={4} className="ui-input mt-1.5"/></label>
      <label className="flex items-start gap-2 text-[13.5px]"><input type="checkbox" name="permission" value="yes" required className="mt-1"/> This person agreed to have their words shown on the Ella website.</label>
      <button className="ui-btn w-full">Add to website</button>
    </form></details>
  </section>}
