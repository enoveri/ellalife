"use client";
import Link from "next/link";
import {useEffect} from "react";

export default function ErrorPage({error, reset}: {error: Error & {digest?: string}; reset: () => void}) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <section role="alert" className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="ui-eyebrow">Something went wrong</p>
      <h1 className="font-display text-[36px] leading-[1.05]">This page didn't open.</h1>
      <p className="text-[15px] text-[#785c58]">Check your connection and try again. If it keeps happening, tell Ella{error.digest ? <> and mention code {error.digest}</> : null}.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <button className="ui-btn" onClick={() => { reset(); location.reload(); }}>Try again</button>
        <Link className="ui-btn-secondary" href="/">Home</Link>
      </div>
    </section>
  );
}
