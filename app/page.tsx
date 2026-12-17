import Image from "next/image";import Link from "next/link";
import {ArrowRight,ShoppingBag,CalendarDays,NotebookPen,Target,ChevronRight,Sparkles} from "lucide-react";
import {ProductCard} from "@/components/product-card";import {products} from "@/lib/products";
const shortcuts=[{label:"Shop",href:"/shop",Icon:ShoppingBag},{label:"Programs",href:"/programs",Icon:Target},{label:"Journal",href:"/customer/journal",Icon:NotebookPen},{label:"Workshops",href:"/experiences",Icon:CalendarDays}];
export default function Home(){return <div className="ui-page mx-auto max-w-6xl space-y-7 px-4 pb-4 pt-3 md:px-8">
  <section className="home-hero">
    <Image src="https://images.pexels.com/photos/5320479/pexels-photo-5320479.jpeg?auto=compress&cs=tinysrgb&w=1200" alt="Woman enjoying an everyday moment" fill priority sizes="(max-width:767px) 100vw, 1100px" className="object-cover object-center"/>
    <div className="home-hero-copy">
      <p className="text-[11px] font-semibold uppercase tracking-[.18em] text-white/85">A space for your becoming</p>
      <h1 className="font-display text-[42px] leading-[1.02] md:text-7xl">Become what<br/>you <em>imagine.</em></h1>
      <p className="max-w-md text-[15px] leading-relaxed text-white/85">Essentials, guided programs and gentle accountability for the life you are growing into.</p>
      <div className="flex flex-wrap gap-2 pt-1"><Link href="/programs" className="home-cta">Start a program <ArrowRight size={17}/></Link><Link href="/shop" className="home-cta-ghost">Shop the collection</Link></div>
    </div>
  </section>
  <nav aria-label="Quick links" className="grid grid-cols-4 gap-2.5">{shortcuts.map(({label,href,Icon})=><Link key={href} href={href} className="home-tile pressable"><span className="ui-icon"><Icon size={20}/></span><span>{label}</span></Link>)}</nav>
  <section className="space-y-3">
    <div className="ui-section-head"><div><p className="ui-eyebrow">The Ella collection</p><h2 className="mt-1 font-display text-[28px]">Everyday essentials</h2></div><Link href="/shop" className="ui-link">See all <ChevronRight size={16}/></Link></div>
    <div className="home-rail" data-no-ptr>{[products[11],products[18],products[0],products[17],products[5],products[9]].filter(Boolean).map(p=><div key={p.id} className="home-rail-item"><ProductCard p={p}/></div>)}</div>
  </section>
  <section className="home-promo">
    <span className="ui-icon !bg-white/15 !text-white"><Sparkles size={20}/></span>
    <h2 className="font-display text-[30px] leading-tight">Make space for <em>possibility.</em></h2>
    <p className="max-w-xl text-[15px] text-white/85">Guided programs, vision setting and a community that keeps you accountable.</p>
    <div className="flex flex-wrap gap-2"><Link href="/programs" className="home-cta">Explore programs <ArrowRight size={17}/></Link><Link href="/experiences" className="home-cta-ghost">Experiences</Link></div>
  </section>
</div>}
