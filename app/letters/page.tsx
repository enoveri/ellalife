import Link from "next/link";
import { MailOpen, ArrowRight } from "lucide-react";
import { db } from "@/lib/programs";
export const dynamic = "force-dynamic";
export default async function Letters() {
  const steps =
    await db()`select day,subject from ella.email_steps t join ella.email_series s on s.id=t.series_id where s.welcome and s.live order by day`;
  return (
    <main className="mx-auto max-w-3xl p-5 space-y-6">
      <header className="rounded-3xl bg-gradient-to-br from-[#612737] to-[#a44b59] p-7 md:p-12 text-[#fff9ef] space-y-4">
        <MailOpen size={38} />
        <p className="uppercase tracking-widest text-xs">Letters from Ella</p>
        <h1 className="font-display text-4xl md:text-6xl">
          Begin with a dream.
        </h1>
        <p>
          Make a little space for the life you want. Start with a free printable
          workbook, My Dream Life Blueprint.
        </p>
        <a
          className="inline-flex items-center gap-2 rounded-full px-5 py-3 bg-[#fff1db] text-[#672e41] font-semibold"
          href="/emails/blueprint"
        >
          Get the free Blueprint <ArrowRight size={17} />
        </a>
      </header>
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
            Sign in, choose Letters from Ella on your dashboard and subscribe.
            You can unsubscribe from any letter.
          </p>
          <Link href="/customer/emails" className="ui-btn">
            Choose my emails →
          </Link>
        </section>
      )}
    </main>
  );
}
