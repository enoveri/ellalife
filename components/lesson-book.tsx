"use client";
import {createContext, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition, type ReactNode} from "react";
import {useRouter} from "next/navigation";
import {Check, ChevronLeft, ChevronRight, List, LoaderCircle, Lock, X} from "lucide-react";
import {complete} from "@/app/programs/actions";

export type BookPage = {id: string; label: string; title: string; module: string; intro: string; done: boolean; content: ReactNode};
type Turn = {from: string; to: string; back: boolean; shift: number; height: number; scroll: number};
/** Saves a page's unsaved answers. Gives back what went wrong, or nothing. */
type Saver = () => Promise<string>;
export const Book = createContext<((lesson: string, save: Saver | null) => void) | null>(null);

const TURN = 900;
const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function LessonBook({program, pages, start, next, waiting, hint}: {
  program: string; pages: BookPage[]; start: string;
  /** The first day that isn't open yet, and how many are still to come. */
  next: {label: string; when: string; at: number} | null; waiting: number; hint: string;
}) {
  const router = useRouter();
  const [at, open] = useState(start), [turn, setTurn] = useState<Turn | null>(null), [listed, list] = useState(false);
  const [problem, fail] = useState(""), [busy, begin] = useTransition();
  const leaves = useRef<HTMLDivElement>(null), savers = useRef(new Map<string, Saver>()), touch = useRef<{x: number; y: number} | null>(null);
  const register = useCallback((lesson: string, save: Saver | null) => { if (save) savers.current.set(lesson, save); else savers.current.delete(lesson); }, []);
  const found = pages.findIndex(p => p.id === at), i = found < 0 ? pages.length - 1 : found, page = pages[i];

  const go = useCallback((to: string) => {
    list(false);
    fail("");
    const box = leaves.current;
    if (!box || turn || to === page.id) return;
    const top = (document.querySelector(".native-header")?.getBoundingClientRect().bottom ?? 60) + 12;
    // The new page starts at its top, while the old one turns away from where it was being read.
    const shift = Math.max(0, top - box.getBoundingClientRect().top);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { open(to); window.scrollBy({top: -shift, behavior: "instant"}); return; }
    setTurn({from: page.id, to, back: pages.findIndex(p => p.id === to) < i, shift, height: window.innerHeight, scroll: window.scrollY - shift});
  }, [turn, page, pages, i]);

  useLayout(() => {
    if (!turn) return;
    // An exact place, because the shorter book may already have moved the scroll.
    if (turn.shift) window.scrollTo({top: turn.scroll, behavior: "instant"});
    const timer = setTimeout(() => {
      open(turn.to);
      setTurn(null);
      document.getElementById("page-" + turn.to)?.focus({preventScroll: true});
    }, TURN);
    return () => clearTimeout(timer);
  }, [turn]);

  // Left and right arrow keys turn the page, except while writing.
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.target as HTMLElement)?.closest?.("input,textarea,select,dialog,[contenteditable]") || document.querySelector("dialog[open]")) return;
      const to = e.key === "ArrowRight" ? pages[i + 1] : e.key === "ArrowLeft" ? pages[i - 1] : null;
      if (to) go(to.id);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [go, pages, i]);

  // The next day appears by itself when its time comes.
  const opens = next?.at || 0;
  useEffect(() => {
    if (!opens) return;
    const look = () => { if (document.visibilityState === "visible" && Date.now() >= opens) router.refresh(); };
    const wait = opens - Date.now(), timer = wait > 0 && wait < 86400000 ? setTimeout(look, wait + 2000) : undefined;
    document.addEventListener("visibilitychange", look);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", look); };
  }, [opens, router]);

  const finish = () => begin(async () => {
    fail("");
    try {
      const unsaved = await savers.current.get(page.id)?.();
      if (unsaved) return fail(unsaved);
      const data = new FormData();
      data.set("program", program);
      data.set("lesson", page.id);
      const wrong = await complete(data);
      if (wrong) return fail(wrong);
    } catch { return fail("Couldn't save. Check your connection and try again: what you typed is still here."); }
    if (pages[i + 1]) go(pages[i + 1].id);
  });

  const contents = useMemo(() => {
    const groups: {module: string; items: BookPage[]}[] = [];
    for (const p of pages) { const last = groups.at(-1); if (last && last.module === p.module) last.items.push(p); else groups.push({module: p.module, items: [p]}); }
    return groups;
  }, [pages]);

  return (
    <Book.Provider value={register}>
      <div className="book" id="book">
        <div className="book-head">
          <span className="book-name">Page {i + 1} of {pages.length + waiting}</span>
          <button type="button" className="book-list" aria-expanded={listed} aria-controls="book-contents" onClick={() => list(!listed)}>{listed ? <X size={16} /> : <List size={16} />}{listed ? "Close" : "Contents"}</button>
        </div>
        <nav id="book-contents" className="book-contents" aria-label="Contents" hidden={!listed}>
          <h2>Contents</h2>
          {contents.map((g, n) => (
            <div key={n}>
              {g.module && <h3>{g.module}</h3>}
              <ol>{g.items.map(p => <li key={p.id}><button type="button" aria-current={p.id === page.id ? "page" : undefined} onClick={() => go(p.id)}><span>{p.label}</span><span className="book-entry">{p.title}</span><i aria-hidden /><span>{p.done ? <Check size={16} aria-label="Complete" /> : pages.indexOf(p) + 1}</span></button></li>)}</ol>
            </div>
          ))}
          {next && <p><Lock size={14} />{next.label} opens {next.when}.{waiting > 1 ? ` ${waiting} more days to come, one at a time.` : ""}</p>}
        </nav>
        <div
          ref={leaves}
          className="book-leaves"
          data-turning={turn ? (turn.back ? "back" : "next") : undefined}
          style={turn ? {height: turn.height} : undefined}
          onTouchStart={e => {
            const t = e.touches[0];
            touch.current = e.touches.length === 1 && t.clientX > 28 && !(e.target as HTMLElement).closest("input,textarea,select") ? {x: t.clientX, y: t.clientY} : null;
          }}
          onTouchEnd={e => {
            const s = touch.current, t = e.changedTouches[0];
            touch.current = null;
            if (!s || window.getSelection()?.toString()) return;
            const x = t.clientX - s.x, y = Math.abs(t.clientY - s.y), to = x < 0 ? pages[i + 1] : pages[i - 1];
            if (Math.abs(x) > 70 && Math.abs(x) > y * 2.2 && to) go(to.id);
          }}
        >
          {pages.map((p, n) => {
            const role = turn ? (p.id === turn.from ? "from" : p.id === turn.to ? "to" : "") : "", before = pages[n - 1], after = pages[n + 1];
            const shown = turn ? !!role : p.id === page.id;
            return (
              <article
                key={p.id}
                className="leaf"
                hidden={!shown}
                inert={!!turn}
                data-role={role || undefined}
                aria-labelledby={"page-" + p.id}
                style={turn && role ? {top: role === "from" ? -turn.shift : 0, ["--oy" as string]: (role === "from" ? turn.shift : 0) + turn.height / 2 + "px"} : undefined}
              >
                <header className="leaf-open">
                  <span className="book-ribbon" data-done={p.done || undefined} aria-hidden>{p.done && <Check size={14} strokeWidth={3} />}</span>
                  <div className="leaf-open-in">
                    {p.module && <p className="leaf-module">{p.module}</p>}
                    <p className="leaf-day">{p.label}</p>
                    <h2 id={"page-" + p.id} tabIndex={-1}>{p.title}</h2>
                    <span className="leaf-ornament" aria-hidden>❦</span>
                    {p.intro && <p className="leaf-intro">{p.intro}</p>}
                    {p.done && <p className="leaf-done"><Check size={15} />Complete</p>}
                  </div>
                </header>
                <div className="leaf-text">
                  {p.content}
                  <footer className="leaf-foot">
                    {!p.done && <button type="button" className="ui-btn" disabled={busy} onClick={finish}>{busy ? <><LoaderCircle size={17} className="animate-spin" />Saving…</> : after ? <>Mark complete and turn the page</> : <>Mark {p.label} complete</>}</button>}
                    {problem && shown && <p role="alert" className="safe-note" data-bad="">{problem}</p>}
                    {!after && next && <p className="leaf-wait"><Lock size={15} className="shrink-0" /><span><strong>{next.label} opens {next.when}.</strong>{hint && n === 0 ? " " + hint : ""}</span></p>}
                    {!after && !next && p.done && pages.every(x => x.done) && <p className="leaf-wait"><span><strong>You have reached the last page. Well done!</strong></span></p>}
                    <div className="leaf-nav">
                      {before ? <button type="button" onClick={() => go(before.id)} aria-label={"Turn back to " + before.label + ", " + before.title}><ChevronLeft size={18} />{before.label}</button> : <span />}
                      <span className="leaf-number" aria-label={"Page " + (n + 1)}>{n + 1}</span>
                      {after ? <button type="button" onClick={() => go(after.id)} aria-label={"Turn to " + after.label + ", " + after.title}>{after.label}<ChevronRight size={18} /></button> : <span />}
                    </div>
                  </footer>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </Book.Provider>
  );
}
