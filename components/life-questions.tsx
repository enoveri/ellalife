import Link from "next/link";
import {ArrowRight} from "lucide-react";

/** The rose band that introduces the question notes floating over the home page. */
export function LifeQuestions() {
  return (
    <section className="lq band" aria-labelledby="lq-title">
      <div className="lq-marks" aria-hidden>{Array.from({length: 6}, (_, i) => <span key={i} className="font-display">?</span>)}</div>
      <div className="lq-head">
        <p className="ui-eyebrow">Ever asked yourself</p>
        <h2 id="lq-title" className="font-display">The questions we carry <em>quietly.</em></h2>
      </div>
      <div className="lq-foot">
        <p>If one of these is yours, tap it and Ella will help you work through it. You do not have to answer it alone.</p>
        <Link href="/customer/consultations/new" className="home-cta">Ask Ella your question <ArrowRight size={17} /></Link>
      </div>
    </section>
  );
}
