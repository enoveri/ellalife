import {HeartHandshake, Footprints, Lock, MapPin} from "lucide-react";
import {Accent} from "@/components/accent";
import type {About} from "@/lib/about";

/** "Why us", shown on both the home page and the About page. */
export function WhyElla({about: a}: {about: About}) {
  const reasons = [
    {Icon: HeartHandshake, title: a.why1Title, text: a.why1Text}, {Icon: Footprints, title: a.why2Title, text: a.why2Text},
    {Icon: Lock, title: a.why3Title, text: a.why3Text}, {Icon: MapPin, title: a.why4Title, text: a.why4Text},
  ];
  return (
    <section className="space-y-5">
      <div className="max-w-2xl"><p className="ui-eyebrow">Why Ella</p><h2 className="accent-title mt-1 font-display text-[28px] leading-tight"><Accent text={a.whyTitle} /></h2></div>
      <ul className="why-grid">{reasons.map(({Icon, title, text}, i) => <li key={i}><span className="ui-icon"><Icon size={20} /></span><strong className="font-display">{title}</strong><span>{text}</span></li>)}</ul>
    </section>
  );
}
