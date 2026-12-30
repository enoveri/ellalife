"use client";
import {useEffect, useRef, useState} from "react";
import Link from "next/link";
import {askHref} from "@/lib/ask";
import type {Note} from "@/lib/notes";

const skin = ["#8A5337", "#5C3423", "#A9714B", "#6E4029"], top = ["#E8BAB9", "#F1D9A7", "#C9D3AE", "#E7A98F"];
/** Simple drawn faces. They are illustrations of "someone like you", not real members. */
function Face({n}: {n: number}) {
  const again = Math.floor(n / 8), s = skin[(n + again) % 4], t = top[(n * 3 + 1 + again) % 4], k = "#2B1814";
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

const paper = ["#FFFAF3", "#F9D9D2", "#F6E3B4", "#DDE5C6", "#F5C9B4", "#EDBFC8"];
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
      {shape === "star" && <path d="M100 14l25 48 53 9-37 39 8 54-49-24-49 24 8-54-37-39 53-9z" stroke={fill} strokeWidth="26" strokeLinejoin="round" />}
      {shape === "tag" && <><path d="M64 6h72l48 46v132a10 10 0 01-10 10H26a10 10 0 01-10-10V52z" /><circle cx="100" cy="34" r="10" fill="rgba(69,44,41,.3)" /></>}
      {shape === "leaf" && <><path d="M8 192C-10 74 62 0 194 8c6 124-62 200-186 184z" /><path d="M8 192C52 140 110 82 170 34" fill="none" stroke="rgba(157,68,85,.2)" strokeWidth="2.5" /></>}
      {shape === "hexagon" && <path d="M100 16l72 42v84l-72 42-72-42V58z" stroke={fill} strokeWidth="24" strokeLinejoin="round" />}
      {shape === "clover" && <><circle cx="60" cy="60" r="54" /><circle cx="140" cy="60" r="54" /><circle cx="60" cy="140" r="54" /><circle cx="140" cy="140" r="54" /><circle cx="100" cy="100" r="30" /></>}
      {shape === "drop" && <path d="M100 2c22 40 88 72 88 120a88 74 0 01-176 0C12 74 78 42 100 2z" />}
      {shape === "ticket" && <><path d="M4 32h192v46a22 22 0 000 44v46H4v-46a22 22 0 000-44z" /><path d="M12 42h176M12 158h176" fill="none" stroke="rgba(157,68,85,.35)" strokeWidth="1.5" strokeDasharray="5 6" /></>}
      {shape === "sun" && <>{ring(14, 80, 19)}<circle cx="100" cy="100" r="82" /><circle cx="100" cy="100" r="76" fill="none" stroke="rgba(157,68,85,.3)" strokeWidth="1.5" /></>}
    </svg>
  );
}

type Box = {left: number; top: number; right: number; bottom: number};
type Spot = {left: number; anchor: HTMLElement; dy: number};
const over = (a: Box, b: Box) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

const ALWAYS = 8, howMany = (width: number) => width < 768 ? 11 : width < 1024 ? 16 : 24;
const nowhere = (anchor: HTMLElement): Spot => ({left: -9999, anchor, dy: 0});

/**
 * Finds a random place for every note over the finished page. Notes take no space of their own: they may lie
 * over photos, colour and empty corners, and a place that would hide words or buttons is only used if nothing
 * better turns up. The page is cut into one stretch per note so they end up spread from top to bottom.
 * The first few are always shown. The rest only fill free places, more of them on larger screens.
 */
function findSpots(page: HTMLElement, sizes: number[]): Spot[] {
  const at = page.getBoundingClientRect(), width = at.width;
  const box = (r: DOMRect, pad = 0): Box => ({left: r.left - at.left - pad, top: r.top - at.top - pad, right: r.right - at.left + pad, bottom: r.bottom - at.top + pad});
  const words: Box[] = [], buttons: Box[] = [];
  const walk = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode;
    if (!n.nodeValue?.trim() || n.parentElement?.closest(".notes-layer, [aria-hidden]")) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    for (const r of range.getClientRects()) if (r.width > 1) words.push(box(r, 5));
  }
  // Buttons, the coach's portrait and the shop photos stay clear.
  page.querySelectorAll(".home-cta, .home-cta-ghost, .ui-link, summary, .coach-photo, .home-rail").forEach(e => buttons.push(box(e.getBoundingClientRect(), 8)));
  // Notes can be tapped, so one may lie over part of a linked card but never over most of it.
  const cards = [...page.querySelectorAll("a, button")].filter(e => !e.closest(".notes-layer, .site-footer")).map(e => box(e.getBoundingClientRect())).filter(o => o.right > o.left && o.bottom > o.top);
  const toggle = document.querySelector(".home-about")?.getBoundingClientRect();
  if (toggle?.width) buttons.push(box(toggle, 8));
  const sections = [...page.children].filter((e): e is HTMLElement => e instanceof HTMLElement && !e.matches(".notes-layer, .site-footer"));
  const last = sections[sections.length - 1], end = last.offsetTop + last.offsetHeight, taken: Box[] = [], shown = Math.min(sizes.length, howMany(width)), first = Math.min(ALWAYS, shown);
  return sizes.map((s, n) => {
    if (n >= shown) return nowhere(sections[0]);
    const extra = n >= first, i = extra ? n - first : n, stretch = end / (extra ? shown - first : first);
    let options: {score: number; left: number; top: number; box: Box}[] = [];
    const look = (from: number, to: number, tries: number) => {
      for (let t = 0; t < tries; t++) {
        const left = -s * .07 + Math.random() * (width - s * .86), top = Math.max(16, from + Math.random() * Math.max(1, to - from - s));
        const b = {left: left - 6, top: top - 14, right: left + s + 6, bottom: Math.min(top + s + 10, end + 40)};
        if (top + s > end - 8 || taken.some(o => over(b, {left: o.left - 24, top: o.top - 40, right: o.right + 24, bottom: o.bottom + 40}))) continue;
        const hide = (list: Box[]) => list.reduce((sum, o) => sum + over(b, o), 0) / (s * s);
        const buried = cards.some(o => over(b, o) > .45 * (o.right - o.left) * (o.bottom - o.top));
        options.push({score: hide(words) + hide(buttons) * 6 + (buried ? 2 : 0), left, top, box: b});
      }
    };
    look(i * stretch, (i + 1) * stretch + s * .5, 260);
    // A crowded stretch: a light touch on the words is fine, else try just outside it, and only then the whole page.
    if (!options.some(o => o.score < .05)) look((i - .5) * stretch, (i + 1.5) * stretch, 400);
    if (!options.some(o => o.score < .05)) look(0, end, 500);
    options = options.sort((a, b) => a.score - b.score);
    const good = options.filter(o => o.score <= options[0].score + .004), pick = good[Math.floor(Math.random() * good.length)];
    if (!pick || (extra && pick.score > .05)) return nowhere(sections[0]);
    taken.push(pick.box);
    const anchor = [...sections].reverse().find(e => e.offsetTop <= pick.top + s / 2) || sections[0];
    return {left: pick.left, anchor, dy: pick.top - anchor.offsetTop};
  });
}

/** The questions as paper notes floating over the whole home page. Taps go through them to whatever is below. */
export function FloatingNotes({notes: given}: {notes: Note[]}) {
  // Kept from the first drawing, so notes don't change when the page refreshes itself.
  const [notes] = useState(given), layer = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = layer.current, page = list?.parentElement;
    if (!list || !page) return;
    const items = [...list.children] as HTMLElement[];
    let spots: Spot[] = [], width = 0, timer = 0;
    const settle = () => {
      // A new width means a new layout, so look again. Otherwise each note just stays with its own section.
      if (page.clientWidth !== width) { width = page.clientWidth; spots = findSpots(page, items.map(e => e.offsetWidth)); }
      items.forEach((e, i) => { e.style.left = spots[i].left + "px"; e.style.top = spots[i].anchor.offsetTop + spots[i].dy + "px"; e.style.visibility = spots[i].left < -999 ? "hidden" : ""; e.dataset.placed = ""; });
    };
    const watch = new ResizeObserver(() => { clearTimeout(timer); timer = window.setTimeout(settle, width ? 60 : 350); });
    // Wait for the fonts, so words are measured where they really are.
    let live = true;
    document.fonts.ready.then(() => { if (live) watch.observe(page); });
    return () => { live = false; clearTimeout(timer); watch.disconnect(); };
  }, []);
  return (
    <ul className="notes-layer" ref={layer} aria-label="Questions people ask themselves">
      {notes.map(n => (
        <li key={n.q} className="qn" data-shape={n.shape} data-long={n.q.length > 58 || undefined} style={{"--n": n.size, "--vary": n.vary, "--turn": `${n.turn}deg`, transitionDelay: `${n.beat * .6}s`} as React.CSSProperties}>
          <Link href={askHref(n.q)} prefetch={false} className="qn-float" style={{animationDuration: `${5.5 + n.beat * 3}s`, animationDelay: `-${n.beat * 5}s`}}>
            <Paper shape={n.shape} fill={paper[n.tone]} />
            <Face n={n.face} />
            <span className="qn-mark font-display" aria-hidden>?</span>
            <span className="qn-text font-display">{n.q}</span>
            <span className="sr-only">Ask Ella about this</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
