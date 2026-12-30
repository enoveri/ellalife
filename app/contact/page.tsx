import Link from "next/link";
import {ArrowRight, Mail, MessageCircleHeart, Package} from "lucide-react";
import {ContactForm} from "@/components/contact-form";
import {PageHero} from "@/components/page-hero";
import {SiteFooter} from "@/components/site-footer";
import {auth} from "@/lib/auth/server";
import {CONTACT_INBOX} from "@/lib/contact-topics";
import {db} from "@/lib/programs";
import {listed} from "@/lib/seo";

export const dynamic = "force-dynamic";
export const metadata = listed("/contact", "Contact Ella", "Ask a question, get help with an order or tell us about a problem. Send Ella a message, with a picture if it helps.");

/** Members don't have to type what we already know. The page still works if that can't be read. */
async function known() {
  try {
    const {data} = await auth.getSession();
    if (!data?.user) return null;
    const [p] = await db()`select display_name, phone from ella.profiles where user_id = ${data.user.id}::uuid`;
    return {name: String(p?.display_name || data.user.name || ""), email: String(data.user.email || ""), phone: String(p?.phone || "")};
  } catch { return null; }
}

export default async function Contact() {
  const me = await known();
  return (
    <div className="ella-home home-flow ui-page">
      <PageHero photo="coffee" eyebrow="Contact" title={<>We would love to <em>hear from you.</em></>} text="Ask a question, get help with an order, or tell us how we can help.">
        <a href="#message" className="home-cta">Write a message <ArrowRight size={17} /></a>
      </PageHero>
      <section id="message" className="contact band">
        <ContactForm name={me?.name || ""} email={me?.email || ""} phone={me?.phone || ""} />
        <aside className="space-y-3">
          <h2 className="font-display text-[24px] leading-tight">Other ways to reach us</h2>
          <div className="ui-list">
            <a href={"mailto:" + CONTACT_INBOX} className="ui-row"><span className="ui-icon"><Mail size={19} /></span><span className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold">Email</strong><small className="break-all text-[13.5px] text-[#785c58]">{CONTACT_INBOX}</small></span></a>
            <Link href="/customer/consultations/new" className="ui-row"><span className="ui-icon"><MessageCircleHeart size={19} /></span><span className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold">Ask Ella for guidance</strong><small className="text-[13.5px] text-[#785c58]">For personal help with a goal</small></span></Link>
            <Link href="/customer/orders" className="ui-row"><span className="ui-icon"><Package size={19} /></span><span className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold">My orders</strong><small className="text-[13.5px] text-[#785c58]">See where your order is</small></span></Link>
          </div>
        </aside>
      </section>
      <SiteFooter />
    </div>
  );
}
