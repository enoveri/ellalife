import Link from "next/link";import {requireAdmin} from "@/lib/auth/admin";import {db} from "@/lib/programs";import {saveCoach} from "./actions";import {ImageField} from "@/components/image-field";import {Newspaper,Quote,Heart,ChevronRight,ExternalLink,CheckCircle2} from "lucide-react";export const dynamic="force-dynamic";
const label="block text-[13px] font-semibold text-[#785c58]";
export default async function Website({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){await requireAdmin();const q=await searchParams,s=db();
  const [coach,counts]=await Promise.all([s`select coach_name,headline,bio,photo_data is not null as has_photo,extract(epoch from updated_at)::bigint as v from ella.site_profile where id`,s`select (select count(*)::int from ella.blog_posts where published_at is not null) as live,(select count(*)::int from ella.blog_posts where published_at is null) as drafts,(select count(*)::int from ella.testimonials where status='Pending') as pending,(select count(*)::int from ella.testimonials where status='Approved') as approved`]);
  const c=coach[0]||{coach_name:"Ella",headline:"",bio:"",has_photo:false},n=counts[0];
  return <section className="mx-auto max-w-3xl space-y-5 px-4 py-6 md:px-8">
    <header className="space-y-1.5"><p className="ui-eyebrow">Your website</p><h1 className="font-display text-[34px] leading-[1.05]">Website</h1><p className="text-[15px] text-[#785c58]">What visitors see on the Ella home page: your story, introduction, articles and stories from members.</p><Link href="/" target="_blank" className="ui-link pt-1">View the home page <ExternalLink size={14}/></Link></header>
    {q.saved&&<p role="status" className="ui-card-tint flex items-center gap-2 p-3 text-[14px] font-medium text-[#833646]"><CheckCircle2 size={18}/> Saved. The home page is updated.</p>}
    {q.error&&<p role="alert" className="ui-card-tint p-3 text-[14px] text-[#833646]">That photo couldn't be used. Try a JPEG or PNG.</p>}
    <div className="ui-list">
      <Link href="/studio/website/about" className="ui-row"><span className="ui-icon"><Heart size={19}/></span><span className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold">About page</strong><small className="block text-[13px] text-[#785c58]">Your story, what you believe, why Ella and the floating questions</small></span><ChevronRight size={17} className="text-[#A08A85]"/></Link>
      <Link href="/studio/website/blog" className="ui-row"><span className="ui-icon"><Newspaper size={19}/></span><span className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold">Blog · The Ella edit</strong><small className="block text-[13px] text-[#785c58]">{n.live} published · {n.drafts} {n.drafts===1?"draft":"drafts"}</small></span><ChevronRight size={17} className="text-[#A08A85]"/></Link>
      <Link href="/studio/website/stories" className="ui-row"><span className="ui-icon"><Quote size={19}/></span><span className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold">Member stories</strong><small className="block text-[13px] text-[#785c58]">{n.approved} on the website{n.pending?` · ${n.pending} waiting for you`:""}</small></span>{n.pending>0&&<span className="studio-tab-n">{n.pending}</span>}<ChevronRight size={17} className="text-[#A08A85]"/></Link>
    </div>
    <form action={saveCoach} id="coach" className="ui-card space-y-4 p-4">
      <div><h2 className="font-display text-[22px]">Meet Ella</h2><p className="mt-1 text-[13.5px] text-[#785c58]">Introduce yourself on the home and About pages. This section stays hidden until you write a bio.</p></div>
      <ImageField name="photo" current={c.has_photo?"/api/site/coach-photo?v="+c.v:null} max={900} shape="round" label="Add your photo" removeName={c.has_photo?"remove_photo":undefined}/>
      <label className={label}>Name<input name="coach_name" defaultValue={c.coach_name} maxLength={80} className="ui-input mt-1.5"/></label>
      <label className={label}>Headline<input name="headline" defaultValue={c.headline} maxLength={160} placeholder="e.g. Life coach helping women build lives they love" className="ui-input mt-1.5"/></label>
      <label className={label}>Bio<textarea name="bio" defaultValue={c.bio} maxLength={2000} rows={6} placeholder="Your story, who you help and how you work." className="ui-input mt-1.5"/></label>
      <button className="ui-btn w-full">Save introduction</button>
    </form>
  </section>}
