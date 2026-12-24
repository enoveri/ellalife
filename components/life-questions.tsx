import Link from "next/link";
import {ArrowRight} from "lucide-react";
import {QuestionNote} from "@/components/question-note";
import type {Note} from "@/lib/notes";

/** The rose band that introduces the question notes scattered down the home page. */
export function LifeQuestions({notes}: {notes: Note[]}) {
  return (
    <section className="lq band" aria-labelledby="lq-title">
      <div className="lq-head">
        <p className="ui-eyebrow">Ever asked yourself</p>
        <h2 id="lq-title" className="font-display">The questions we carry <em>quietly.</em></h2>
      </div>
      {notes.map(n => <div key={n.q} className="note-area"><QuestionNote note={n} /></div>)}
      <div className="lq-foot">
        <p>If one of these is yours, you are in the right place. You do not have to answer it alone.</p>
        <Link href="/customer/consultations/new" className="home-cta">Ask Ella your question <ArrowRight size={17} /></Link>
      </div>
    </section>
  );
}
