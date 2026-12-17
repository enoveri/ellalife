import Link from "next/link";import {db} from "@/lib/programs";import {readingMinutes} from "@/lib/site";import {Newspaper} from "lucide-react";import {PostCard} from "@/components/post-card";
export const revalidate=300;export const metadata={title:"The Ella edit",description:"Articles and inspiration from Ella for a more intentional everyday."};
export default async function Blog(){let posts:Record<string,any>[]=[];try{posts=await db()`select id,slug,title,excerpt,category,body,published_at,cover_data is not null as has_cover,extract(epoch from updated_at)::bigint as v from ella.blog_posts where published_at is not null and published_at<=now() order by published_at desc limit 100`}catch{}
  const [lead,...rest]=posts;
  return <div className="ui-page mx-auto max-w-5xl space-y-6 px-4 pt-4 md:px-8">
    <header className="space-y-1.5"><p className="ui-eyebrow">The Ella edit</p><h1 className="font-display text-[38px] leading-none">Read, reflect, <em className="text-[#9D4455]">grow.</em></h1><p className="text-[15px] text-[#785c58]">Articles and inspiration for a more intentional everyday.</p></header>
    {lead?<>
      <Link href={"/blog/"+lead.slug} className="blog-lead pressable">{lead.has_cover?<img src={`/api/blog/${lead.id}/cover?v=${lead.v}`} alt=""/>:<span className="blog-cover-blank"><Newspaper size={34}/></span>}<span className="blog-lead-copy"><span className="ui-eyebrow !text-white/85">{lead.category||"Latest"} · {readingMinutes(lead.body)} min read</span><strong className="font-display text-[28px] leading-[1.1]">{lead.title}</strong>{lead.excerpt&&<span className="line-clamp-2 text-[14.5px] text-white/85">{lead.excerpt}</span>}</span></Link>
      {rest.length>0&&<div className="grid gap-4 sm:grid-cols-2">{rest.map(p=><PostCard key={p.id} p={p}/>)}</div>}
    </>:<div className="ui-card space-y-2 p-8 text-center"><span className="ui-icon mx-auto"><Newspaper size={20}/></span><h2 className="font-display text-[22px]">New articles are on the way</h2><p className="text-[14px] text-[#785c58]">Ella's first pieces will appear here soon.</p></div>}
  </div>}
