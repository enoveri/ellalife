import type {Metadata} from "next";
import Link from "next/link";

export const metadata: Metadata = {title: "Page not found"};

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="ui-eyebrow">Page not found</p>
      <h1 className="font-display text-[36px] leading-[1.05]">This page isn't here.</h1>
      <p className="text-[15px] text-[#785c58]">The link may be old, or the page may have been moved or taken down.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Link className="ui-btn" href="/customer">Go to My space</Link>
        <Link className="ui-btn-secondary" href="/">Home</Link>
      </div>
    </section>
  );
}
