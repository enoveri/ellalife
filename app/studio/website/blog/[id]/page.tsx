import Link from "next/link";import {notFound} from "next/navigation";import {requireAdmin} from "@/lib/auth/admin";import {db,uuid} from "@/lib/programs";import {savePost,deletePost} from "../../actions";import {ImageField} from "@/components/image-field";import {CheckCircle2,ExternalLink} from "lucide-react";export const dynamic="force-dynamic";
const label="block text-[13px] font-semibold text-[#785c58]";
const notes:Record<string,string>={published:"Published. It's live on the blog and the home page.",unpublished:"Moved back to drafts. It's no longer public.",draft:"Draft saved."};
export default async function EditPost({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{saved?:string;error?:string}>}){await requireAdmin();const raw=(await params).id,q=await searchParams;
  let p:Record<string,any>|null=null;
  if(raw!=="new"){let id:string;try{id=uuid(raw)}catch{notFound()}p=(await db()`select id,slug,title,excerpt,body,category,published_at,cover_data is not null as has_cover,extract(epoch from updated_at)::bigint as v from ella.blog_posts where id=${id}::uuid`)[0]||null;if(!p)notFound();}
  const live=!!p?.published_at;
  return <section className="mx-auto max-w-3xl space-y-5 px-4 py-6 md:px-8">
    <Link href="/studio/website/blog" className="ui-link">‹ All articles</Link>
    <header className="flex items-end justify-between gap-3"><div className="space-y-1.5"><p className="ui-eyebrow">{p?(live?"Published":"Draft"):"New article"}</p><h1 className="font-display text-[30px] leading-[1.08]">{p?"Edit article":"Write an article"}</h1></div>{live&&<Link href={"/blog/"+p!.slug} target="_blank" className="ui-link shrink-0">View <ExternalLink size={14}/></Link>}</header>
    {q.saved&&<p role="status" className="ui-card-tint flex items-center gap-2 p-3 text-[14px] font-medium text-[#833646]"><CheckCircle2 size={18}/> {notes[q.saved]||"Saved."}</p>}
    {q.error&&<p role="alert" className="ui-card-tint p-3 text-[14px] text-[#833646]">{q.error==="photo"?"That cover image couldn't be used. Try a JPEG or PNG.":"Give the article a title."}</p>}
    <form action={savePost} className="space-y-4">
      {p&&<input type="hidden" name="id" value={p.id}/>}
      <div className="ui-card space-y-4 p-4">
        <div><p className={label}>Cover image</p><div className="mt-2"><ImageField name="cover" current={p?.has_cover?`/api/blog/${p.id}/cover?v=${p.v}`:null} max={1400} label="Add a cover" removeName={p?.has_cover?"remove_cover":undefined}/></div></div>
        <label className={label}>Title<input name="title" required maxLength={150} defaultValue={p?.title||""} placeholder="e.g. Five habits for a calmer morning" className="ui-input mt-1.5 !text-[17px] !font-semibold"/></label>
        <label className={label}>Topic <span className="font-normal text-[#A08A85]">(optional)</span><input name="category" maxLength={40} defaultValue={p?.category||""} placeholder="e.g. Habits, Career, Wellness" className="ui-input mt-1.5"/></label>
        <label className={label}>Summary<textarea name="excerpt" maxLength={300} rows={2} defaultValue={p?.excerpt||""} placeholder="One or two sentences shown on the home page and blog list." className="ui-input mt-1.5"/></label>
      </div>
      <div className="ui-card space-y-2 p-4">
        <label className={label}>Article<textarea name="body" maxLength={50000} rows={16} defaultValue={p?.body||""} placeholder={"Write your article here.\n\nLeave a blank line between paragraphs."} className="ui-input mt-1.5 font-[inherit] leading-relaxed"/></label>
        <p className="text-[12px] leading-relaxed text-[#A08A85]">Formatting: a blank line starts a new paragraph · <b>## </b>at the start of a line makes a heading · <b>- </b>makes a bullet list · <b>&gt; </b>makes a quote · <b>**words**</b> makes them bold.</p>
      </div>
      <details className="dash-add"><summary>Web address</summary><label className={label+" mt-2"}>ellalife.org/blog/<input name="slug" maxLength={80} defaultValue={p?.slug||""} placeholder="made from the title if left empty" className="ui-input mt-1.5"/></label></details>
      <div className="grid gap-2">{live?<><button name="intent" value="publish" className="ui-btn w-full">Save changes</button><button name="intent" value="unpublish" className="ui-btn-secondary w-full">Unpublish (back to draft)</button></>:<><button name="intent" value="publish" className="ui-btn w-full">Publish</button><button name="intent" value="draft" className="ui-btn-secondary w-full">Save draft</button></>}</div>
    </form>
    {p&&<details className="pt-2"><summary className="cursor-pointer text-[13px] font-semibold text-[#9D4455]">Delete this article</summary><form action={deletePost} className="mt-2 ui-card space-y-2 p-4"><input type="hidden" name="id" value={p.id}/><p className="text-[13.5px]">This removes the article for good. It can't be undone.</p><button className="ui-btn-secondary w-full !border-[#9D4455] !text-[#9D4455]">Delete article</button></form></details>}
  </section>}
