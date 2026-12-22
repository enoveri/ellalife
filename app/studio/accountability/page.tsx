import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/programs";
import { group } from "@/lib/target-state";
import Link from "next/link";
import { ArrowUpRight, Target } from "lucide-react";
export default async function Accountability({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  await requireAdmin();
  const groups = [
    "Follow-up due",
    "Needs review",
    "Behind",
    "Check-in due",
    "Awaiting check-in",
    "On track",
    "Achieved",
    "Consultation only",
  ];
  const { show } = await searchParams;
  const rows =
    await db()`select g.case_id,g.goal_title,g.status,g.meeting,g.follow_due,g.follow_up,g.reported_at,g.share_progress,p.display_name,
case when share_progress then progress end progress,case when share_progress then last_activity end last_activity,case when share_progress then blocked end blocked,case when share_progress then overdue end overdue,case when share_progress then completed_at end completed_at,case when share_progress then reviewed end reviewed
from ella.target_summary g left join ella.profiles p on p.user_id=g.user_id where g.case_id is not null order by g.follow_up nulls last,g.case_id`;
  const list = rows
    .filter((g) => !show || group(g) === show)
    .sort((a, b) => groups.indexOf(group(a)) - groups.indexOf(group(b)));
  return (
    <section className="space-y-5 mx-auto max-w-6xl p-4">
      <p className="ui-eyebrow flex gap-2 items-center">
        <Target size={18} /> Coaching
      </p>
      <h1 className="font-display text-3xl">Accountability</h1>
      <p>
        Each shared target appears once, with its latest consultation. Open it
        to message the member or update their plan.
      </p>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {groups.map((label) => (
          <Link
            href={"/studio/accountability?show=" + encodeURIComponent(label)}
            key={label}
            className={
              "rounded-2xl border border-black/10 p-4 text-sm " +
              (show === label ? "bg-[#803e50] text-white" : "bg-white/70")
            }
          >
            <strong className="block text-2xl">
              {rows.filter((g) => group(g) === label).length}
            </strong>
            {label}
          </Link>
        ))}
      </div>
      <Link className="ui-link" href="/studio/accountability">
        All targets ({rows.length})
      </Link>
      {!list.length && <p>No targets in this group.</p>}
      {list.map((g) => (
        <Link
          key={g.case_id}
          href={"/studio/consultations/" + g.case_id}
          className="ui-card p-4 flex flex-wrap gap-4 items-center"
        >
          <div className="flex-1 min-w-44 break-words">
            <p className="ui-eyebrow">{g.display_name || "Member"}</p>
            <h2 className="font-display text-xl">{g.goal_title}</h2>
            <p className="text-sm">
              {g.status} ·{" "}
              {g.share_progress
                ? g.progress +
                  "%" +
                  (g.blocked ? " · Stuck" : "") +
                  (g.overdue ? " · Overdue" : "")
                : "Progress private"}{" "}
              {g.follow_up &&
                " · Follow-up " +
                  new Date(g.follow_up).toISOString().slice(0, 10)}
            </p>
          </div>
          <span className="ui-badge">{group(g)}</span>
          <ArrowUpRight />
        </Link>
      ))}
    </section>
  );
}
