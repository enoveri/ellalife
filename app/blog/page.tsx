import Link from "next/link";import {db} from "@/lib/programs";import {readingMinutes} from "@/lib/site";import {Newspaper} from "lucide-react";import {PageHero} from "@/components/page-hero";import {SiteFooter} from "@/components/site-footer";import {listed} from "@/lib/seo";import {PostCard} from "@/components/post-card";
export const revalidate=300;export const metadata=listed("/blog","The Ella edit","Articles and inspiration from Ella for a more intentional everyday.");
export default async function Blog(){let posts:Record<string,any>[]=[];try{posts=await db()`select id,slug,title,excerpt,category,body,published_at,cover_data is not null as has_cover,extract(epoch from updated_at)::bigint as v from ella.blog_posts where published_at is not null and published_at<=now() order by published_at desc limit 100`}catch{}
  const [lead,...rest]=posts;
  return <div className="ui-page mx-auto max-w-5xl space-y-6 px-4 pt-4 md:px-8">
    <PageHero photo="window" focus="30% 70%" eyebrow="The Ella edit" title={<>Read, reflect, <em>grow.</em></>} text="Articles and inspiration for a more intentional everyday."/>
    {lead?<>
      <Link href={"/blog/"+lead.slug} className="blog-lead pressable">{lead.has_cover?<img src={`/api/blog/${lead.id}/cover?v=${lead.v}`} alt=""/>:<span className="blog-cover-blank"><Newspaper size={34}/></span>}<span className="blog-lead-copy"><span className="ui-eyebrow !text-white/85">{lead.category||"Latest"} · {readingMinutes(lead.body)} min read</span><strong className="font-display text-[28px] leading-[1.1]">{lead.title}</strong>{lead.excerpt&&<span className="line-clamp-2 text-[14.5px] text-white/85">{lead.excerpt}</span>}</span></Link>
      {rest.length>0&&<div className="grid gap-4 sm:grid-cols-2">{rest.map(p=><PostCard key={p.id} p={p}/>)}</div>}
    </>:<div className="ui-card space-y-2 p-8 text-center"><span className="ui-icon mx-auto"><Newspaper size={20}/></span><h2 className="font-display text-[22px]">New articles are on the way</h2><p className="text-[14px] text-[#785c58]">Ella's first pieces will appear here soon.</p></div>}
    <SiteFooter/>
  </div>}
