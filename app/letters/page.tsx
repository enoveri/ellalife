import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { SiteFooter } from "@/components/site-footer";
import { listed } from "@/lib/seo";
import { db } from "@/lib/programs";
export const dynamic = "force-dynamic";
export const metadata = listed("/letters", "Letters from Ella", "A gentle email series from Ella, starting with a free Dream Life Blueprint workbook.");
export default async function Letters() {
  const steps =
    await db()`select day,subject from ella.email_steps t join ella.email_series s on s.id=t.series_id where s.welcome and s.live order by day`;
  return (
    <main className="letters-page mx-auto ella-home max-w-5xl p-5 space-y-6">
      <PageHero
        photo="pink-desk"
        focus="60% 75%"
        eyebrow="Letters from Ella"
        title={<>Begin with a <em>dream.</em></>}
        text="Make a little space for the life you want. Start with a free printable workbook, My Dream Life Blueprint."
      >
        <a className="home-cta" href="/emails/blueprint">
          Get the free Blueprint <ArrowRight size={17} />
        </a>
      </PageHero>
      {steps.length > 0 && (
        <section className="ui-card p-6 space-y-4">
          <h2 className="font-display text-3xl">Inside the welcome series</h2>
          {steps.map((x) => (
            <div key={x.day} className="flex gap-4 items-center">
              <span className="ui-badge whitespace-nowrap">Day {x.day}</span>
              <p>{x.subject}</p>
            </div>
          ))}
          <p className="text-sm">
            New members receive these automatically. Already a member? Choose
            your emails below. You can unsubscribe from any letter.
          </p>
          <Link href="/customer/emails" className="ui-btn">
            Choose my emails →
          </Link>
        </section>
      )}
      <SiteFooter />
    </main>
  );
}
