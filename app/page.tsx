import Image from "next/image";import Link from "next/link";
import {ArrowRight,ShoppingBag,Target,ChevronRight,Sparkles,Newspaper,MessageCircleHeart,CalendarCheck,Compass,HeartHandshake,Quote,Lock,Smartphone,Wallet,Clock} from "lucide-react";
import {ProductCard} from "@/components/product-card";import {PostCard} from "@/components/post-card";import {products} from "@/lib/products";
import {db} from "@/lib/programs";import {siteContent} from "@/lib/site";
export const revalidate=300;

const shortcuts=[{label:"Programs",href:"/programs",Icon:Target},{label:"Shop",href:"/shop",Icon:ShoppingBag},{label:"Blog",href:"/blog",Icon:Newspaper},{label:"Ask Ella",href:"/customer/consultations/new",Icon:MessageCircleHeart}];
const steps=[
  {Icon:Compass,title:"Choose your path",text:"Pick a guided program, or ask Ella for help with a goal that matters to you."},
  {Icon:CalendarCheck,title:"Show up daily",text:"Short lessons, daily check-ins and a private journal keep you moving, one day at a time."},
  {Icon:HeartHandshake,title:"Get personal guidance",text:"Ella reviews your goal, builds an action plan with you and meets you online or in person."},
];
const faqs=[
  {Icon:Wallet,q:"How do I pay?",a:"With MTN or Airtel Mobile Money. Send the amount to the number shown at checkout, then enter your transaction ID. Ella confirms the payment and lets you know."},
  {Icon:Clock,q:"How do consultations work?",a:"Tell Ella about your goal and how you'd like to meet: written guidance, online, in person or flexible. She reviews it, replies privately and proposes a time that suits you."},
  {Icon:Lock,q:"Is my journal private?",a:"Yes. Your journal entries are for you alone. Ella only sees an entry if you choose to share it with her."},
  {Icon:Smartphone,q:"Do I need to download an app?",a:"No. Ella works in your browser. You can also add it to your home screen to open it like an app and get reminders."},
];

async function featuredPrograms(){try{return await db()`select id,title,description,duration_days,self_paced,price_ugx from ella.programs where published order by created_at desc limit 3`}catch{return []}}

export default async function Home(){
  const [{coach,posts,stories},programs]=await Promise.all([siteContent(),featuredPrograms()]);
  return <div className="ui-page mx-auto max-w-6xl space-y-9 px-4 pb-4 pt-3 md:px-8">
  <section className="home-hero">
    <Image src="https://images.pexels.com/photos/5320479/pexels-photo-5320479.jpeg?auto=compress&cs=tinysrgb&w=1200" alt="Woman enjoying an everyday moment" fill priority sizes="(max-width:767px) 100vw, 1100px" className="object-cover object-center"/>
    <div className="home-hero-copy">
      <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-white/85">Life coaching · Programs · Community</p>
      <h1 className="font-display text-[42px] leading-[1.02] md:text-7xl">Become what<br/>you <em>imagine.</em></h1>
      <p className="max-w-md text-[15px] leading-relaxed text-white/85">Guided programs, personal coaching and gentle accountability for the life you are growing into.</p>
      <div className="flex flex-wrap gap-2 pt-1"><Link href="/programs" className="home-cta">Start a program <ArrowRight size={17}/></Link><Link href="/customer/consultations/new" className="home-cta-ghost">Talk to Ella</Link></div>
    </div>
  </section>

  <nav aria-label="Quick links" className="!mt-5 grid grid-cols-4 gap-2.5">{shortcuts.map(({label,href,Icon})=><Link key={href} href={href} className="home-tile pressable"><span className="ui-icon"><Icon size={20}/></span><span>{label}</span></Link>)}</nav>

  {coach&&<section className="coach-card">
    {coach.has_photo?<img src={"/api/site/coach-photo?v="+coach.v} alt={coach.coach_name} className="coach-photo"/>:<span className="coach-photo coach-photo-blank font-display">{String(coach.coach_name).charAt(0)}</span>}
    <div className="space-y-2.5"><p className="ui-eyebrow">Meet your coach</p><h2 className="font-display text-[30px] leading-[1.05]">Hi, I'm <em className="text-[#9D4455]">{coach.coach_name}.</em></h2>{coach.headline&&<p className="text-[16px] font-semibold leading-snug">{coach.headline}</p>}<p className="whitespace-pre-line text-[15px] leading-relaxed text-[#785c58]">{coach.bio}</p><Link href="/customer/consultations/new" className="ui-link pt-1">Ask me for guidance <ArrowRight size={16}/></Link></div>
  </section>}

  <section className="space-y-4">
    <div><p className="ui-eyebrow">How it works</p><h2 className="mt-1 font-display text-[28px] leading-tight">Small steps, <em className="text-[#9D4455]">real change.</em></h2></div>
    <ol className="grid gap-3 md:grid-cols-3">{steps.map(({Icon,title,text},i)=><li key={title} className="step-card"><span className="step-n font-display">{i+1}</span><span className="ui-icon"><Icon size={19}/></span><strong className="block text-[16px] font-semibold">{title}</strong><span className="block text-[14px] leading-relaxed text-[#785c58]">{text}</span></li>)}</ol>
  </section>

  {programs.length>0&&<section className="space-y-3">
    <div className="ui-section-head"><div><p className="ui-eyebrow">Guided programs</p><h2 className="mt-1 font-display text-[28px]">Start your next chapter</h2></div><Link href="/programs" className="ui-link">All <ChevronRight size={16}/></Link></div>
    <div className="grid gap-3 md:grid-cols-3">{programs.map((p,i)=><Link key={p.id} href={"/programs/"+p.id} className="program-card pressable"><div className="program-card-band" data-tone={i%3}><span className="ui-badge !bg-white/20 !text-white">{p.self_paced?"Self-paced":p.duration_days+" days"}</span><strong className="program-card-price">{Number(p.price_ugx)?"UGX "+Number(p.price_ugx).toLocaleString("en-US"):"Free"}</strong></div><div className="space-y-1.5 p-4"><h3 className="font-display text-[21px] leading-snug">{p.title}</h3><p className="line-clamp-2 text-[14px] text-[#785c58]">{p.description}</p></div></Link>)}</div>
  </section>}

  {stories.length>0&&<section className="space-y-3">
    <div><p className="ui-eyebrow">In their words</p><h2 className="mt-1 font-display text-[28px]">Stories from the Ella community</h2></div>
    <div className="story-rail" data-no-ptr>{stories.map(t=><figure key={t.id} className="story-card"><Quote size={22} className="text-[#9D4455] opacity-60"/><blockquote className="font-display text-[18px] italic leading-snug">“{t.quote}”</blockquote><figcaption className="mt-auto pt-2 text-[13.5px]"><strong>{t.name}</strong>{t.context&&<span className="block text-[12.5px] text-[#785c58]">{t.context}</span>}</figcaption></figure>)}</div>
  </section>}

  <section className="space-y-3">
    <div className="ui-section-head"><div><p className="ui-eyebrow">The Ella collection</p><h2 className="mt-1 font-display text-[28px]">Everyday essentials</h2></div><Link href="/shop" className="ui-link">See all <ChevronRight size={16}/></Link></div>
    <div className="home-rail" data-no-ptr>{[products[11],products[18],products[0],products[17],products[5],products[9]].filter(Boolean).map(p=><div key={p.id} className="home-rail-item"><ProductCard p={p}/></div>)}</div>
  </section>

  {posts.length>0&&<section className="space-y-3">
    <div className="ui-section-head"><div><p className="ui-eyebrow">The Ella edit</p><h2 className="mt-1 font-display text-[28px]">From the blog</h2></div><Link href="/blog" className="ui-link">All articles <ChevronRight size={16}/></Link></div>
    <div className="grid gap-4 md:grid-cols-3">{posts.map(p=><PostCard key={p.id} p={p}/>)}</div>
  </section>}

  <section className="space-y-3">
    <div><p className="ui-eyebrow">Good to know</p><h2 className="mt-1 font-display text-[28px]">Questions, answered</h2></div>
    <div className="ui-list">{faqs.map(({Icon,q,a})=><details key={q} className="faq"><summary className="ui-row"><span className="ui-icon"><Icon size={19}/></span><strong className="flex-1 text-[15px] font-semibold">{q}</strong><ChevronRight size={17} className="faq-chev text-[#A08A85]"/></summary><p className="px-4 pb-4 pl-[66px] text-[14.5px] leading-relaxed text-[#785c58]">{a}</p></details>)}</div>
  </section>

  <section className="home-promo">
    <span className="ui-icon !bg-white/15 !text-white"><Sparkles size={20}/></span>
    <h2 className="font-display text-[30px] leading-tight">Your space for <em>becoming.</em></h2>
    <p className="max-w-xl text-[15px] text-white/85">Create your free account to join programs, keep a private journal, check in daily and talk to Ella.</p>
    <div className="flex flex-wrap gap-2"><Link href="/account" className="home-cta">Open My space <ArrowRight size={17}/></Link><Link href="/install" className="home-cta-ghost">Add to home screen</Link></div>
  </section>
</div>}
