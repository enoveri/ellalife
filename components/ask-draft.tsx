"use client";
import {useEffect, useRef, type ReactNode} from "react";

const NAMES = ["title", "category", "context", "barriers", "support", "format"];
const keyFor = (ask: string) => "ella-ask:" + ask;

/** Before sign-in: keeps the answers in this tab and moves on to sign in. */
export function AskForm({ask, href, className, children}: {ask: string; href: string | null; className?: string; children: ReactNode}) {
  return (
    <form
      className={className}
      onSubmit={e => {
        e.preventDefault();
        if (!href) return;
        const data = new FormData(e.currentTarget);
        try { sessionStorage.setItem(keyFor(ask), JSON.stringify(Object.fromEntries(NAMES.map(n => [n, String(data.get(n) || "")])))); } catch {}
        location.assign(href);
      }}
    >
      {children}
    </form>
  );
}

/** After sign-in: puts those answers back into the form around it, once. */
export function AskRestore({ask}: {ask: string}) {
  const here = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const form = here.current?.closest("form");
    if (!form) return;
    try {
      const saved = JSON.parse(sessionStorage.getItem(keyFor(ask)) || "null");
      if (!saved) return;
      for (const n of NAMES) {
        const el = form.elements.namedItem(n);
        if (typeof saved[n] === "string" && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement)) el.value = saved[n];
      }
      const done = () => { try { sessionStorage.removeItem(keyFor(ask)); } catch {} };
      form.addEventListener("submit", done);
      return () => form.removeEventListener("submit", done);
    } catch {}
  }, [ask]);
  return <span ref={here} hidden />;
}
