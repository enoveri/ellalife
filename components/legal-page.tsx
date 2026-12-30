import {CONTACT, TERMS_DATE} from "@/lib/terms";
import Link from "next/link";

export type Section = {title: string; text: (string | string[])[]};

/** Shared layout for the terms and privacy pages. A list inside `text` becomes bullet points. */
export function LegalPage({title, intro, sections, other}: {title: string; intro: string; sections: Section[]; other: {href: string; label: string}}) {
  return (
    <article className="ui-page mx-auto max-w-2xl space-y-7 px-5 pb-10 pt-5 md:px-8">
      <header className="space-y-3">
        <p className="ui-eyebrow">Ella Life</p>
        <h1 className="font-display text-[36px] leading-[1.06] md:text-[44px]">{title}</h1>
        <p className="text-[16px] leading-relaxed text-[#785c58]">{intro}</p>
        <p className="text-[13px] text-[#785c58]">Last updated {TERMS_DATE}</p>
      </header>
      {sections.map((s, i) => (
        <section key={s.title} className="space-y-2.5">
          <h2 className="font-display text-[23px] leading-tight">{i + 1}. {s.title}</h2>
          {s.text.map((t, j) => typeof t === "string"
            ? <p key={j} className="text-[15.5px] leading-relaxed">{t}</p>
            : <ul key={j} className="list-disc space-y-1.5 pl-5 text-[15.5px] leading-relaxed marker:text-[#9D4455]">{t.map(x => <li key={x}>{x}</li>)}</ul>)}
        </section>
      ))}
      <footer className="ui-card space-y-2 p-5 text-[15px]">
        <p>Questions? <Link className="font-semibold text-[#9D4455] underline" href="/contact">Send us a message</Link> or write to <a className="font-semibold text-[#9D4455] underline" href={"mailto:" + CONTACT}>{CONTACT}</a>.</p>
        <p><Link className="ui-link" href={other.href}>{other.label}</Link></p>
      </footer>
    </article>
  );
}
