import { CaseHero } from "@/components/consultation-hero";
import { CalendarDays, Tags, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/admin";
import { db, date } from "@/lib/programs";
import { statuses } from "@/lib/consultations";
import { Inbox, ChevronRight } from "lucide-react";
export const dynamic = "force-dynamic";
export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const u = await requireAdmin(),
    q = await searchParams;
  const filter = statuses.includes(q.status || "") ? q.status : null,
    s = db();
  const [rows, counts] = await Promise.all([
    s`select c.id,(select count(*) from ella.consultation_messages m where m.consultation_id=c.id and m.kind<>'Status') as messages,c.goal_title,c.category,c.status,c.assigned_to,c.updated_at,c.preferred_format,p.display_name,advisor.display_name as advisor from ella.goal_consultations c left join ella.profiles p on p.user_id=c.user_id left join ella.profiles advisor on advisor.user_id=c.assigned_to where (${filter}::text is null or c.status=${filter}) order by (c.status='Submitted') desc,(c.status='Closed'),c.updated_at desc limit 200`,
    s`select status,count(*)::int as count from ella.goal_consultations group by status`,
  ]);
  const n = (x: string) => counts.find((c) => c.status === x)?.count || 0,
    total = counts.reduce((a, c) => a + Number(c.count), 0);
  return (
    <section className="cs-shell">
      <CaseHero>
        <p className="cs-kicker">Ella studio · Member support</p>
        <h1>Consultations</h1>
        <p>
          {total - n("Closed")} active · {n("Submitted")} awaiting review
        </p>
      </CaseHero>
      <div className="cs-links">
        <Link href="/studio/calendar">
          <CalendarDays size={17} />
          Calendar
        </Link>
        <Link href="/studio/pricing#consultation">
          <Tags size={17} />
          Pricing
        </Link>
        <Link href="/studio/accountability">
          Accountability <ArrowUpRight size={16} />
        </Link>
      </div>
      <nav aria-label="Filter by status" className="ui-rail" data-no-ptr>
        <Link
          href="/studio/consultations"
          className="ui-chip"
          aria-pressed={!filter}
        >
          All<span className="ui-chip-n">{total}</span>
        </Link>
        {statuses.map((x) => (
          <Link
            key={x}
            href={"/studio/consultations?status=" + encodeURIComponent(x)}
            className="ui-chip"
            aria-pressed={filter === x}
          >
            {x}
            <span className="ui-chip-n">{n(x)}</span>
          </Link>
        ))}
      </nav>
      {rows.length ? (
        <div className="cs-cases">
          {rows.map((c) => (
            <Link
              key={c.id}
              href={"/studio/consultations/" + c.id}
              className="cs-case"
            >
              <span className="ui-avatar">
                {String(c.display_name || "E")
                  .trim()
                  .charAt(0)
                  .toUpperCase()}
              </span>
              <span className="min-w-0 flex-1 space-y-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="ui-status" data-s={c.status}>
                    {c.status}
                  </span>
                  <small className="text-[12px] text-[#A08A85]">
                    {date(c.updated_at)} · {c.messages} messages
                  </small>
                </span>
                <strong className="block break-words text-[16px] font-semibold leading-snug">
                  {c.goal_title}
                </strong>
                <small className="block text-[13px] text-[#785c58]">
                  {c.display_name || "Ella member"} · {c.category} ·{" "}
                  {c.preferred_format}
                </small>
                <small
                  className={
                    "block text-[12px] " +
                    (c.assigned_to === u.id
                      ? "font-semibold text-[#9D4455]"
                      : "text-[#A08A85]")
                  }
                >
                  {c.assigned_to === u.id
                    ? "Assigned to you"
                    : c.advisor
                      ? "Advisor: " + c.advisor
                      : "Unassigned"}
                </small>
              </span>
              <ChevronRight size={17} className="mt-1 text-[#A08A85]" />
            </Link>
          ))}
        </div>
      ) : (
        <div className="ui-card space-y-2 p-6 text-center">
          <span className="ui-icon mx-auto">
            <Inbox size={20} />
          </span>
          <p className="text-[15px] text-[#785c58]">
            No consultations {filter ? `marked “${filter}”` : "yet"}.
          </p>
        </div>
      )}
    </section>
  );
}
