import Link from "next/link";
import { UsersRound, ChevronRight, Search } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { SiteFooter } from "@/components/site-footer";
import { listed } from "@/lib/seo";
import { db } from "@/lib/programs";
import { CourseCard, RateCredit } from "@/components/course-card";
import { categories } from "@/lib/course-design";
export const dynamic = "force-dynamic";
export const metadata = listed("/programs", "Programs", "Guided personal growth programs from Ella, with short lessons and a supportive community.");
export default async function Programs({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const rows =
    await db()`select id,title,description,duration_days,self_paced,price_ugx,category,art_id,design_version from ella.programs where published order by created_at desc`;
  const q = String(params.q || "")
      .trim()
      .slice(0, 100),
    category = String(params.category || "");
  const visible = rows.filter(
    (p) =>
      (!category || category === String(p.category)) &&
      (p.title + " " + p.description).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="ui-page course-library mx-auto space-y-6 px-4 py-6 md:px-8">
      <PageHero
        photo="coffee"
        focus="50% 35%"
        eyebrow="Ella programs"
        title={<>Your next <em>chapter.</em></>}
        text="Choose a goal and build a routine with guided lessons and the Ella community."
      />
      {(rows.length > 1 || q || category) && (
        <form className="catalogue-search" action="/programs">
          <input
            type="search"
            className="ui-input"
            name="q"
            defaultValue={q}
            aria-label="Search programmes"
            placeholder="Find a programme"
          />
          <select
            className="ui-input"
            aria-label="Programme category"
            name="category"
            defaultValue={category}
          >
            <option value="">All categories</option>
            {categories.map(
              (c, i) =>
                rows.some((p) => p.category === i) && (
                  <option key={c} value={i}>
                    {c}
                  </option>
                ),
            )}
          </select>
          <button className="ui-btn">
            <Search size={17} />
            Search
          </button>
          {(q || category) && (
            <Link href="/programs" className="ui-link">
              Reset
            </Link>
          )}
        </form>
      )}
      {visible.length ? (
        <div className="course-grid">
          {visible.map((p) => (
            <CourseCard key={p.id} p={p} />
          ))}
        </div>
      ) : (
        <div className="ui-card p-6">
          {rows.length
            ? "No matching programmes. Try another topic."
            : "New programmes are coming soon."}
        </div>
      )}
      <RateCredit paid={visible.some((p) => +p.price_ugx > 0)} />
      <Link href="/community" className="ui-list ui-row pressable">
        <span className="ui-icon">
          <UsersRound size={19} />
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block">The Ella community</strong>
          <small>Share progress and stay accountable together</small>
        </span>
        <ChevronRight size={17} />
      </Link>
      <SiteFooter />
    </div>
  );
}
