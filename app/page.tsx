import {Fragment} from "react";import {CourseCard,RateCredit} from "@/components/course-card";import {MoveRight} from "lucide-react";
import Image from "next/image";import Link from "next/link";
import {ArrowRight,ChevronRight,CalendarCheck,Compass,HeartHandshake,Quote,Lock,Smartphone,Wallet,Clock} from "lucide-react";
import {ProductCard} from "@/components/product-card";import {PostCard} from "@/components/post-card";import {listProducts} from "@/lib/shop";
import {db} from "@/lib/programs";import {siteContent} from "@/lib/site";import {listed} from "@/lib/seo";import {SiteFooter} from "@/components/site-footer";import {LifeQuestions} from "@/components/life-questions";import {WhyElla} from "@/components/why-ella";import {Accent} from "@/components/accent";import {STORY_PHOTO,questionList} from "@/lib/about";import {scatter} from "@/lib/notes";import {FloatingNotes} from "@/components/floating-notes";
export const dynamic="force-dynamic";
export const metadata=listed("/","Ella | Become What You Imagine","Life coaching in Uganda: guided programs, personal guidance, a private journal and a community for the life you are growing into.");

const doors=[
  {photo:"window",focus:"35% 75%",title:"Programs",text:"Guided lessons, one day at a time",href:"/programs"},
  {photo:"coffee",focus:"45% 60%",title:"Ask Ella",text:"Private, personal guidance",href:"/customer/consultations/new"},
  {photo:"pink-desk",focus:"60% 80%",title:"Journal",text:"Your own quiet place to write",href:"/customer/journal"},
  {photo:"notes",focus:"35% 50%",title:"Shop",text:"Finds for your home and routines",href:"/shop"},
];
const steps=[
  {Icon:Compass,title:"Choose your path",text:"Pick a guided program, or ask Ella for help with a goal that matters to you."},
  {Icon:CalendarCheck,title:"Show up daily",text:"Short lessons, daily check-ins and a private journal keep you moving, one day at a time."},
  {Icon:HeartHandshake,title:"Get personal guidance",text:"Ella reviews your goal, builds an action plan with you and meets you online or in person."},
];
const faqs=[
  {Icon:Wallet,q:"How do I pay?",a:"With MTN or Airtel Mobile Money. Send the amount to the number shown, then enter the number and name you paid with. Ella checks the payment and lets you know. For shop orders you can also pay cash on delivery."},
  {Icon:Clock,q:"How do consultations work?",a:"Tell Ella about your goal and how you'd like to meet: written guidance, online, in person or flexible. She reviews it, replies privately and proposes a time that suits you."},
  {Icon:Lock,q:"Is my journal private?",a:"Yes. Your journal entries are for you alone. Ella only sees an entry if you choose to share it with her."},
  {Icon:Smartphone,q:"Do I need to download an app?",a:"No. Ella works in your browser. You can also add it to your home screen to open it like an app and get reminders."},
];

async function featuredPrograms(){try{return await db()`select id,title,description,duration_days,self_paced,price_ugx,category,art_id,design_version from ella.programs where published order by created_at desc limit 3`}catch{return []}}

export default async function Home(){
  const [{coach,about,storyPhoto,posts,stories},programs,products]=await Promise.all([siteContent(),featuredPrograms(),listProducts().catch(()=>[])]);const featured=products.filter(p=>p.featured&&p.left!==0),finds=(featured.length?featured:products).slice(0,8);
  const parts:[string,React.ReactNode][]=[
  ["questions",<LifeQuestions/>],
  ["who",<section className="duo band">
    <img src="/photos/writing.webp" alt="" loading="lazy"/>
    <div className="duo-copy"><p className="ui-eyebrow">Who we are</p><blockquote className="font-display"><Accent text={about.belief}/></blockquote><p>{about.beliefText}</p><Link href="/about#story" className="ui-link">Read a letter from Ella <ArrowRight size={16}/></Link></div>
  </section>],
  ["coach",coach&&<section className="coach band">
    {coach.has_photo?<img src={"/api/site/coach-photo?v="+coach.v} alt={coach.coach_name} className="coach-photo"/>:<span className="coach-photo coach-photo-blank font-display">{String(coach.coach_name).charAt(0)}</span>}
    <div className="space-y-2.5"><p className="ui-eyebrow">Meet your coach</p><h2 className="font-display text-[30px] leading-[1.05]">Hi, I'm <em className="text-[#9D4455]">{coach.coach_name}.</em></h2>{coach.headline&&<p className="text-[16px] font-semibold leading-snug">{coach.headline}</p>}<p className="whitespace-pre-line text-[15px] leading-relaxed text-[#785c58]">{coach.bio}</p><Link href="/customer/consultations/new" className="ui-link pt-1">Ask me for guidance <ArrowRight size={16}/></Link></div>
  </section>],
  ["why",<WhyElla about={about}/>],
  ["stories",stories.length>0&&<section className="band space-y-5">
    <div><p className="ui-eyebrow">In their words</p><h2 className="mt-1 font-display text-[28px]">Stories from the Ella community</h2></div>
    <div className="story-rail" data-no-ptr>{stories.map(t=><figure key={t.id} className="story-card"><Quote size={22} className="text-[#9D4455] opacity-60"/><blockquote className="font-display text-[18px] italic leading-snug">“{t.quote}”</blockquote><figcaption className="mt-auto pt-2 text-[13.5px]"><strong>{t.name}</strong>{t.context&&<span className="block text-[12.5px] text-[#785c58]">{t.context}</span>}</figcaption></figure>)}</div>
  </section>],
  ["how",<section className="how band">
    <div><p className="ui-eyebrow">How it works</p><h2 className="mt-1 font-display text-[28px] leading-tight">Small steps, <em className="text-[#9D4455]">real change.</em></h2></div>
    <ol className="journey grid gap-3 md:grid-cols-3">{steps.map(({Icon,title,text},i)=><li key={title} className="step-card">{i<2&&<MoveRight className="connector" aria-hidden/>}<span className="step-n font-display">{i+1}</span><span className="ui-icon"><Icon size={19}/></span><strong className="block text-[16px] font-semibold">{title}</strong><span className="block text-[14px] leading-relaxed text-[#785c58]">{text}</span></li>)}</ol>
  </section>],
  ["begin",<section className="begin band"><div><p className="ui-eyebrow">Where to begin</p><h2 className="mt-1 font-display text-[28px] leading-tight">Take the first step <em className="text-[#9D4455]">today.</em></h2></div>
  <nav aria-label="Where to begin" className="doors">{doors.map(d=><Link key={d.href} href={d.href} className="door pressable"><img src={`/photos/${d.photo}.webp`} alt="" style={{objectPosition:d.focus}}/><span className="door-copy"><strong className="font-display">{d.title}</strong><span>{d.text}</span></span></Link>)}</nav></section>],
  ["programs",programs.length>0&&<section className="band space-y-5">
    <div className="ui-section-head"><div><p className="ui-eyebrow">Guided programs</p><h2 className="mt-1 font-display text-[28px]">Start your next chapter</h2></div><Link href="/programs" className="ui-link">All <ChevronRight size={16}/></Link></div>
    <div className="course-grid">{programs.map(p=><CourseCard key={p.id} p={p}/>)}</div><RateCredit paid={programs.some(p=>+p.price_ugx>0)}/></section>],
  ["shop",<section className="band band-paper space-y-5">
    <div className="ui-section-head"><div><p className="ui-eyebrow">The Ella collection</p><h2 className="mt-1 font-display text-[28px]">Everyday essentials</h2></div><Link href="/shop" className="ui-link">See all <ChevronRight size={16}/></Link></div>
    <div className="home-rail" data-no-ptr>{finds.map(p=><div key={p.id} className="home-rail-item"><ProductCard p={p}/></div>)}</div>
  </section>],
  ["blog",posts.length>0&&<section className="band space-y-5">
    <div className="ui-section-head"><div><p className="ui-eyebrow">The Ella edit</p><h2 className="mt-1 font-display text-[28px]">From the blog</h2></div><Link href="/blog" className="ui-link">All articles <ChevronRight size={16}/></Link></div>
    <div className="grid gap-4 md:grid-cols-3">{posts.map(p=><PostCard key={p.id} p={p}/>)}</div>
  </section>],
  ["faq",<section className="band space-y-5">
    <div><p className="ui-eyebrow">Good to know</p><h2 className="mt-1 font-display text-[28px]">Questions, answered</h2></div>
    <div className="faq-lines">{faqs.map(({Icon,q,a})=><details key={q} className="faq"><summary className="ui-row"><span className="ui-icon"><Icon size={19}/></span><strong className="flex-1 text-[15px] font-semibold">{q}</strong><ChevronRight size={17} className="faq-chev text-[#A08A85]"/></summary><p className="pb-5 pl-[54px] text-[14.5px] leading-relaxed text-[#785c58]">{a}</p></details>)}</div>
    <p className="flex flex-wrap items-center gap-x-4 gap-y-3 text-[15px] text-[#785c58]">Didn’t find your answer? <Link href="/contact" className="ui-btn-secondary">Contact us <ArrowRight size={16}/></Link></p>
  </section>],
  ["promo",<section className="photo-promo band">
    <img src="/photos/terrace.webp" alt="" loading="lazy"/>
    <div><h2 className="font-display">Your space for <em>becoming.</em></h2><p>Create your free account to join programs, keep a private journal, check in daily and talk to Ella.</p><div className="flex flex-wrap gap-2"><Link href="/account" className="home-cta">Open My space <ArrowRight size={17}/></Link><Link href="/install" className="home-cta-ghost">Add to home screen</Link></div></div>
  </section>],
  ];
  return <div className="ella-home home-flow ui-page">
  <section className="lh band">
    <div className="lh-media"><Image src="/photos/terrace.webp" alt="" fill priority unoptimized/></div>
    <img src="/photos/coffee.webp" alt="" className="lh-float lh-float-a"/><img src="/photos/notes.webp" alt="" className="lh-float lh-float-b"/>
    <div className="lh-space"/>
    <div className="lh-copy">
      <p className="ui-eyebrow">Life coaching in Uganda</p>
      <h1 className="font-display">Become what you <em>imagine.</em></h1>
      <p className="lh-text">You don’t have to figure life out alone. Ella helps you turn a dream into a plan, and a plan into the way you live.</p>
      <div className="flex flex-wrap gap-2 pt-1"><Link href="/programs" className="home-cta">Start a program <ArrowRight size={17}/></Link><Link href="/about" className="home-cta-ghost">Who we are</Link></div>
      <Link href="/about#story" className="lh-letter pressable"><img src={storyPhoto||STORY_PHOTO} alt=""/><span>{about.storyLabel}</span><ArrowRight size={16}/></Link>
    </div>
  </section>
  {parts.map(([key,part])=>part?<Fragment key={key}>{part}</Fragment>:null)}
  <FloatingNotes notes={scatter(questionList(about.questions))}/>
  <SiteFooter/>
</div>}
