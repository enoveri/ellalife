"use client";
import {useState} from "react";
import type {Note} from "@/lib/notes";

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

const paper = ["#FFFAF3", "#F9D9D2", "#F6E3B4", "#DDE5C6", "#F5C9B4", "#A24A5C"];
/** The paper shapes, all drawn on a 200 x 200 sheet. */
function Paper({shape, fill}: {shape: Note["shape"]; fill: string}) {
  const ring = (n: number, r: number, size: number) => Array.from({length: n}, (_, i) => <circle key={i} cx={(100 + r * Math.cos(i * 2 * Math.PI / n)).toFixed(1)} cy={(100 + r * Math.sin(i * 2 * Math.PI / n)).toFixed(1)} r={size} />);
  return (
    <svg viewBox="0 0 200 200" className="qn-paper" aria-hidden fill={fill}>
      {shape === "square" && <><path d="M8 10h184v148l-34 34H8z" /><path d="M158 192l4-30 30-4z" fill="rgba(69,44,41,.2)" /><path d="M62 0h76v22H62z" fill="rgba(200,140,130,.5)" /></>}
      {shape === "circle" && <><circle cx="100" cy="100" r="96" /><circle cx="100" cy="100" r="88" fill="none" stroke="rgba(157,68,85,.35)" strokeWidth="1.5" strokeDasharray="5 6" /></>}
      {shape === "heart" && <path d="M100 194C52 158 4 122 4 68 4 30 32 8 60 8c18 0 32 9 40 24 8-15 22-24 40-24 28 0 56 22 56 60 0 54-48 90-96 126z" />}
      {shape === "flower" && <>{ring(8, 66, 32)}<circle cx="100" cy="100" r="72" /></>}
      {shape === "cloud" && <><circle cx="52" cy="112" r="48" /><circle cx="88" cy="70" r="52" /><circle cx="138" cy="84" r="50" /><circle cx="152" cy="124" r="44" /><circle cx="98" cy="134" r="50" /></>}
      {shape === "arch" && <path d="M14 196V98a86 92 0 01172 0v98z" />}
      {shape === "blob" && <path d="M168 34c26 26 34 72 16 108-18 35-62 56-104 50S6 144 6 100 34 20 76 8c36-10 70 4 92 26z" />}
      {shape === "bubble" && <path d="M40 8h120a34 34 0 0134 34v84a34 34 0 01-34 34H86l-38 34 4-34H40a34 34 0 01-34-34V42A34 34 0 0140 8z" />}
    </svg>
  );
}

/**
 * A question on a paper note, somewhere inside the area it is given. The look is kept from the first
 * drawing, so notes don't jump when the page refreshes itself after the app comes back to the front.
 */
export function QuestionNote({note}: {note: Note}) {
  const [n] = useState(note);
  return (
    <>
      <span className="qn-mark font-display" aria-hidden style={{left: `${n.markX * 100}%`, fontSize: n.markSize, animationDelay: `-${n.beat * 9}s`}}>?</span>
      <div className="qn" data-shape={n.shape} data-tone={n.tone} data-long={note.q.length > 58 || undefined}
        style={{"--n": n.size, "--x": n.x, "--y": n.y, rotate: `${n.turn}deg`} as React.CSSProperties}>
        <div className="qn-float" style={{animationDuration: `${5.5 + n.beat * 3}s`, animationDelay: `-${n.beat * 5}s`}}>
          <Paper shape={n.shape} fill={paper[n.tone]} />
          <Face n={n.face} />
          <p className="font-display">{note.q}</p>
        </div>
      </div>
    </>
  );
}
