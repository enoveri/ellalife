import Link from "next/link";
import {ArrowRight} from "lucide-react";

const skin = ["#8A5337", "#5C3423", "#A9714B", "#6E4029"], top = ["#E8BAB9", "#F1D9A7", "#C9D3AE", "#E7A98F"];
/** Simple drawn faces. They are illustrations of "someone like you", not real members. */
function Face({n}: {n: number}) {
  const s = skin[n % 4], t = top[(n * 3 + 1) % 4], k = "#2B1814";
  return (
    <svg viewBox="0 0 64 64" className="lq-face" aria-hidden>
      <rect width="64" height="64" fill={["#FBE3DC", "#EFE6CF", "#E4E9D6", "#F6D5CF"][n % 4]} />
      {n % 8 === 0 && <circle cx="32" cy="25" r="18.5" fill={k} />}
      {n % 8 === 2 && <><circle cx="32" cy="9.5" r="7" fill={k} /><circle cx="32" cy="26" r="14.5" fill={k} /></>}
      {n % 8 === 4 && <path d="M17 27c0-22 30-22 30 0v21H17z" fill={k} />}
      {n % 8 === 6 && <path d="M15 30C13 8 51 8 49 30l3 24H12z" fill="#B0596A" />}
      <path d="M11 64c1-14 10-18 21-18s20 4 21 18z" fill={t} />
      <path d="M26 38h12v9c-3 5-9 5-12 0z" fill={s} />
      <ellipse cx="32" cy="30" rx="11" ry="13" fill={s} />
      {n % 8 === 1 && <path d="M20 27c-2-17 26-17 24 0-4-8-20-8-24 0z" fill={k} />}
      {n % 8 === 3 && <><path d="M19.500 26C16 8 48 8 44.500 26c-7-6-18-6-25 0z" fill="#9D4455" /><circle cx="43" cy="12" r="5.500" fill="#B96A78" /></>}
      {n % 8 === 5 && <><path d="M20.500 24c1-13 22-13 23 0-6-4-17-4-23 0z" fill={k} /><path d="M21.500 33c1 14 20 14 21 0-3 6-18 6-21 0z" fill={k} /></>}
      {n % 8 === 7 && <path d="M20 28c-4-20 28-20 24 0-1-6-5-9-12-9s-11 3-12 9z" fill="#4A2A1E" />}
      {n % 8 === 6 && <path d="M20.500 27c1-13 22-13 23 0-5-7-18-7-23 0z" fill="#B0596A" />}
      <g fill="none" stroke={k} strokeWidth="1.500" strokeLinecap="round"><path d="M26 30.500c1-1 2-1 3 0M35 30.500c1-1 2-1 3 0" /><path d={n % 2 ? "M29.500 37.500h5" : "M29 37c2 1.500 4 1.500 6 0"} /></g>
    </svg>
  );
}

/** Floating cards with the questions people bring to a life coach. Motion stops for people who ask their phone for less of it. */
export function LifeQuestions({questions}: {questions: string[]}) {
  if (!questions.length) return null;
  return (
    <section className="lq" aria-labelledby="lq-title">
      <div className="lq-marks" aria-hidden>{Array.from({length: 9}, (_, i) => <span key={i}>?</span>)}</div>
      <div className="lq-head">
        <p className="ui-eyebrow">Ever asked yourself</p>
        <h2 id="lq-title" className="font-display">The questions we carry <em>quietly.</em></h2>
      </div>
      <ul className="lq-cards" data-n={questions.length}>
        {questions.map((q, i) => <li key={i} className="lq-slot"><div className="lq-card"><Face n={i} /><p className="font-display">{q}</p></div></li>)}
      </ul>
      <div className="lq-foot">
        <p>If one of these is yours, you are in the right place. You do not have to answer it alone.</p>
        <Link href="/customer/consultations/new" className="home-cta">Ask Ella your question <ArrowRight size={17} /></Link>
      </div>
    </section>
  );
}
