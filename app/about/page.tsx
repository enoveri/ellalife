import Link from "next/link";
import {ArrowRight, CalendarCheck, HeartHandshake, NotebookPen, Sparkles, Target} from "lucide-react";
import {PageHero} from "@/components/page-hero";
import {SiteFooter} from "@/components/site-footer";
import {siteContent} from "@/lib/site";
import {listed} from "@/lib/seo";
export const revalidate = 300;
export const metadata = listed("/about", "About Ella", "Ella is a space for personal growth: guided programs, a private journal, goals you can follow and personal guidance.");

const path = [
  {Icon: Sparkles, word: "Dream it", text: "Give yourself permission to picture the life you want, before you worry about how."},
  {Icon: NotebookPen, word: "Write it", text: "Put it into words in your private journal. Writing helps you hear yourself think."},
  {Icon: Target, word: "Plan it", text: "Turn it into a target with small next actions you can actually do this week."},
  {Icon: CalendarCheck, word: "Become it", text: "Follow a guided program and check in daily, so good intentions become habits."},
  {Icon: HeartHandshake, word: "Live it", text: "Keep going, with Ella and the community beside you when it gets hard."},
];
const ways = [
  {photo: "window", focus: "40% 70%", title: "Guided programs", text: "Short daily lessons, with room to reflect and act.", href: "/programs", cta: "See programs"},
  {photo: "writing", focus: "50% 50%", title: "Personal guidance", text: "Tell Ella about a goal. She replies privately and can meet you online or in person.", href: "/customer/consultations/new", cta: "Ask Ella"},
  {photo: "notes", focus: "30% 50%", title: "Letters from Ella", text: "A gentle email series, starting with a free Dream Life Blueprint workbook.", href: "/letters", cta: "Read more"},
];

export default async function About() {
  const {coach} = await siteContent();
  return (
    <div className="ella-home ui-page mx-auto max-w-6xl space-y-12 px-4 pb-4 pt-3 md:px-8">
      <PageHero photo="pink-desk" focus="40% 45%" eyebrow="About Ella" title={<>You can always <em>begin again.</em></>} text="Ella is a home for personal growth: a place to dream honestly, plan kindly and keep going." />

      <section className="belief">
        <p className="ui-eyebrow">What we believe</p>
        <blockquote className="font-display">The life you desire deserves your <em>attention, intention</em> and <em>effort.</em></blockquote>
        <p>Whether you are discovering personal development for the first time, trying to become more consistent or simply looking for a fresh start, you have a place here.</p>
      </section>

      {coach && <section className="coach-card">
        {coach.has_photo ? <img src={"/api/site/coach-photo?v=" + coach.v} alt={coach.coach_name} className="coach-photo" /> : <span className="coach-photo coach-photo-blank font-display">{String(coach.coach_name).charAt(0)}</span>}
        <div className="space-y-2.5"><p className="ui-eyebrow">Meet your coach</p><h2 className="font-display text-[30px] leading-[1.05]">Hi, I'm <em className="text-[#9D4455]">{coach.coach_name}.</em></h2>{coach.headline && <p className="text-[16px] font-semibold leading-snug">{coach.headline}</p>}<p className="whitespace-pre-line text-[15px] leading-relaxed text-[#785c58]">{coach.bio}</p><Link href="/customer/consultations/new" className="ui-link pt-1">Ask me for guidance <ArrowRight size={16} /></Link></div>
      </section>}

      <section className="space-y-5">
        <div><p className="ui-eyebrow">The Ella way</p><h2 className="mt-1 font-display text-[28px] leading-tight">From a dream to <em className="text-[#9D4455]">a daily life.</em></h2></div>
        <ol className="ella-way">{path.map(({Icon, word, text}) => <li key={word}><span className="ui-icon"><Icon size={19} /></span><span><strong className="font-display">{word}.</strong><span>{text}</span></span></li>)}</ol>
      </section>

      <section className="space-y-5">
        <div><p className="ui-eyebrow">Ways to begin</p><h2 className="mt-1 font-display text-[28px] leading-tight">Choose what you <em className="text-[#9D4455]">need today.</em></h2></div>
        <div className="grid gap-4 md:grid-cols-3">{ways.map(w => <Link key={w.href} href={w.href} className="way-card pressable"><span className="way-media"><img src={`/photos/${w.photo}.webp`} alt="" loading="lazy" style={{objectPosition: w.focus}} /></span><span className="way-copy"><strong className="font-display">{w.title}</strong><span>{w.text}</span><span className="ui-link">{w.cta} <ArrowRight size={16} /></span></span></Link>)}</div>
      </section>

      <section className="photo-promo">
        <img src="/photos/terrace.webp" alt="" loading="lazy" />
        <div><h2 className="font-display">You only need <em>to begin.</em></h2><p>You do not need to have everything figured out.</p><div className="flex flex-wrap gap-2"><Link href="/account" className="home-cta">Open My space <ArrowRight size={17} /></Link><Link href="/programs" className="home-cta-ghost">Explore programs</Link></div></div>
      </section>
      <SiteFooter />
    </div>
  );
}
