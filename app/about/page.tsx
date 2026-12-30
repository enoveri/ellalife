import Link from "next/link";
import {ArrowRight, CalendarCheck, HeartHandshake, NotebookPen, Sparkles, Target} from "lucide-react";
import {PageHero} from "@/components/page-hero";
import {SiteFooter} from "@/components/site-footer";
import {siteContent} from "@/lib/site";
import {STORY_PHOTO} from "@/lib/about";
import {Accent} from "@/components/accent";
import {RichText} from "@/components/rich-text";
import {WhyElla} from "@/components/why-ella";
import {listed} from "@/lib/seo";
export const revalidate = 300;
export const metadata = listed("/about", "About Ella", "Ella is a space for personal growth: guided programs, a private journal, goals you can follow and personal guidance.");

const path = [
  {Icon: Sparkles, word: "Dream it", key: "way1"},
  {Icon: NotebookPen, word: "Write it", key: "way2"},
  {Icon: Target, word: "Plan it", key: "way3"},
  {Icon: CalendarCheck, word: "Become it", key: "way4"},
  {Icon: HeartHandshake, word: "Live it", key: "way5"},
] as const;
const ways = [
  {photo: "window", focus: "40% 70%", title: "Guided programs", text: "Short daily lessons, with room to reflect and act.", href: "/programs", cta: "See programs"},
  {photo: "writing", focus: "50% 50%", title: "Personal guidance", text: "Tell Ella about a goal. She replies privately and can meet you online or in person.", href: "/customer/consultations/new", cta: "Ask Ella"},
  {photo: "notes", focus: "30% 50%", title: "Letters from Ella", text: "A gentle email series, starting with a free Dream Life Blueprint workbook.", href: "/letters", cta: "Read more"},
];

export default async function About() {
  const {coach, about, storyPhoto} = await siteContent();
  return (
    <div className="ella-home home-flow ui-page">
      <PageHero photo="pink-desk" focus="40% 45%" eyebrow="About Ella" title={<Accent text={about.title} />} text={about.intro} />

      <section className="belief band">
        <p className="ui-eyebrow">What we believe</p>
        <blockquote className="font-display"><Accent text={about.belief} /></blockquote>
      </section>

      <section id="story" className="story-of band">
        <img src={storyPhoto || STORY_PHOTO} alt={storyPhoto ? "" : "Ella speaking into a microphone"} />
        <div><p className="ui-eyebrow">{about.storyLabel}</p><h2 className="accent-title font-display"><Accent text={about.storyTitle} /></h2><RichText text={about.story} /></div>
      </section>

      {coach && <section className="coach band">
        {coach.has_photo ? <img src={"/api/site/coach-photo?v=" + coach.v} alt={coach.coach_name} className="coach-photo" /> : <span className="coach-photo coach-photo-blank font-display">{String(coach.coach_name).charAt(0)}</span>}
        <div className="space-y-2.5"><p className="ui-eyebrow">Meet your coach</p><h2 className="font-display text-[30px] leading-[1.05]">Hi, I'm <em className="text-[#9D4455]">{coach.coach_name}.</em></h2>{coach.headline && <p className="text-[16px] font-semibold leading-snug">{coach.headline}</p>}<p className="whitespace-pre-line text-[15px] leading-relaxed text-[#785c58]">{coach.bio}</p><Link href="/customer/consultations/new" className="ui-link pt-1">Ask me for guidance <ArrowRight size={16} /></Link></div>
      </section>}

      <WhyElla about={about} />

      <section className="band space-y-5">
        <div><p className="ui-eyebrow">The Ella way</p><h2 className="mt-1 font-display text-[28px] leading-tight">From a dream to <em className="text-[#9D4455]">a daily life.</em></h2></div>
        <ol className="ella-way">{path.map(({Icon, word, key}) => <li key={word}><span className="ui-icon"><Icon size={19} /></span><span><strong className="font-display">{word}.</strong><span>{about[key]}</span></span></li>)}</ol>
      </section>

      <section className="band space-y-5">
        <div><p className="ui-eyebrow">Ways to begin</p><h2 className="mt-1 font-display text-[28px] leading-tight">Choose what you <em className="text-[#9D4455]">need today.</em></h2></div>
        <div className="ways">{ways.map(w => <Link key={w.href} href={w.href} className="way-card pressable"><span className="way-media"><img src={`/photos/${w.photo}.webp`} alt="" loading="lazy" style={{objectPosition: w.focus}} /></span><span className="way-copy"><strong className="font-display">{w.title}</strong><span>{w.text}</span><span className="ui-link">{w.cta} <ArrowRight size={16} /></span></span></Link>)}</div>
      </section>

      <section className="photo-promo band">
        <img src="/photos/terrace.webp" alt="" loading="lazy" />
        <div><h2 className="font-display">You only need <em>to begin.</em></h2><p>You do not need to have everything figured out.</p><div className="flex flex-wrap gap-2"><Link href="/account" className="home-cta">Open My space <ArrowRight size={17} /></Link><Link href="/programs" className="home-cta-ghost">Explore programs</Link><Link href="/contact" className="home-cta-ghost">Contact us</Link></div></div>
      </section>
      <SiteFooter />
    </div>
  );
}
