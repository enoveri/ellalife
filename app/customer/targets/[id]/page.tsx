import { SafeForm } from "@/components/safe-form";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Flag,
  LockKeyhole,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCircle2,
  Circle,
  Trophy,
} from "lucide-react";
import { customer, cbox } from "@/lib/consultations";
import { db, uuid } from "@/lib/programs";
import { targetState, canBook } from "@/lib/target-state";
import { BookingButton } from "@/components/booking-button";
import { changeTarget } from "../actions";
import { toggleStep } from "../../consultations/actions";
import { Report } from "@/components/target-report";
import { ugx } from "@/lib/payments";
const day = (d: any) =>
  new Date(d).toLocaleDateString("en-GB", {
    timeZone: "Africa/Kampala",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const heading = "flex items-center gap-2 font-display text-2xl";
export default async function Target({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const u = await customer(),
    id = uuid((await params).id),
    s = db();
  const [g] =
    await s`select * from ella.target_summary where id=${id}::uuid and user_id=${u.id}::uuid`;
  if (!g) notFound();
  const [steps, reviews, cases, entries] = await Promise.all([
    s`select id,title,due_date,completed_at,null::uuid as cid,false as closed from ella.target_milestones where goal_id=${id}::uuid union all select a.id,a.title,a.due_date,a.completed_at,c.id,c.status='Closed' from ella.consultation_actions a join ella.goal_consultations c on c.id=a.consultation_id where c.goal_id=${id}::uuid and c.user_id=${u.id}::uuid order by due_date nulls last,title`,
    s`select * from ella.target_reviews where goal_id=${id}::uuid order by created_at desc limit 8`,
    s`select c.*,p.title as recommendation from ella.goal_consultations c left join ella.programs p on p.id=c.recommended_program and p.published where c.goal_id=${id}::uuid and c.user_id=${u.id}::uuid order by round_no desc`,
    s`select id,title,created_at,shared_at from ella.journal_entries where plan_id=${id}::uuid and user_id=${u.id}::uuid order by created_at desc limit 6`,
  ]);
  const hidden = <input type="hidden" name="goal" value={id} />,
    state = targetState(g),
    chat = "/customer/consultations/" + g.case_id;
  return (
    <main className="mx-auto max-w-6xl space-y-5 p-4 md:p-8 text-sm break-words">
      <Link href="/customer#goals" className="ui-link">
        <ArrowLeft size={16} /> My targets
      </Link>
      <header className="relative overflow-hidden rounded-3xl bg-[#793948] text-white p-6 md:p-9 flex items-center gap-5 flex-wrap">
        <div className="absolute -right-16 -bottom-40 size-96 rounded-full border-[52px] border-white/5" />
        <div className="relative flex-1 min-w-40 space-y-2">
          <p className="uppercase tracking-widest text-xs flex gap-2 items-center">
            {g.completed_at ? (
              <>
                <Trophy size={18} />
                Target achieved
              </>
            ) : g.blocked ? (
              "Needs support"
            ) : g.overdue ? (
              "Behind schedule"
            ) : (
              "My target"
            )}{" "}
            {g.target_date && " · " + day(g.target_date)}
          </p>
          <h1 className="font-display text-3xl md:text-4xl">{g.title}</h1>
          {g.outcome && <p>{g.outcome}</p>}
          {!g.completed_at && (
            <p className="text-[#ffe4d9]">
              Next step · {g.next_action || "Choose your first milestone below"}
            </p>
          )}
        </div>
        <div
          className="relative grid size-28 place-items-center rounded-full"
          style={{
            background:
              "conic-gradient(#ffd7ae " + g.progress + "%,#ffffff25 0)",
          }}
        >
          <div className="grid place-items-center rounded-full size-24 bg-[#793948] font-display text-3xl">
            {g.progress}%
          </div>
        </div>
      </header>
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr] items-start">
        <div className="space-y-5 min-w-0">
          <div id="booking" className={cbox + " scroll-mt-24"}>
            <h2 className={heading}>
              <CalendarDays />{" "}
              {g.case_id ? "Working with Stella" : "Choose your path"}
            </h2>
            {!g.case_id && (
              <p>
                Start with milestones below or share your target for personal
                guidance.
              </p>
            )}
            {g.case_id && (
              <>
                <p>
                  Consultation {g.round_no} · {g.status} ·{" "}
                  {g.fee_ugx
                    ? ugx(Number(g.fee_ugx)) +
                      " · " +
                      (g.payment || "Payment due")
                    : "Free"}
                </p>
                {g.meeting && (
                  <p>
                    {g.meeting} · {day(g.starts_at)} at{" "}
                    {new Date(g.starts_at).toLocaleTimeString("en-GB", {
                      timeZone: "Africa/Kampala",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    EAT
                  </p>
                )}
                {g.follow_up && <p>Follow-up · {day(g.follow_up)}</p>}
                {canBook(g) && <BookingButton consultation={g.case_id} />}
                <Link href={chat} className="ui-link">
                  {state.href === chat
                    ? state.label
                    : "Open consultation & messages"}{" "}
                  →
                </Link>
              </>
            )}
            {!g.completed_at && g.can_request && (
              <div className="flex gap-3 items-center flex-wrap">
                <Link
                  className="ui-btn"
                  href={"/customer/consultations/new?goal=" + id}
                >
                  {g.case_id
                    ? "Request a follow-up"
                    : "Ask Stella for guidance"}
                </Link>
                <a href="#steps" className="ui-link">
                  Work on my own ↓
                </a>
              </div>
            )}
            {cases[0]?.report && <Report c={cases[0]} />}
          </div>
          <section id="steps" className={cbox + " scroll-mt-24"}>
            <h2 className={heading}>
              <Flag /> Action plan
            </h2>
            <p>
              {g.done} of {g.total} steps complete
            </p>
            {steps.map((x) => (
              <SafeForm
                key={x.id}
                action={x.cid ? toggleStep : changeTarget}
                className="border-b border-black/10 pb-3"
              >
                {hidden}
                <input type="hidden" name="step" value={x.id} />
                <input type="hidden" name="op" value="toggle" />
                {x.cid && (
                  <input type="hidden" name="consultation" value={x.cid} />
                )}
                {!x.completed_at && (
                  <input type="hidden" name="complete" value="1" />
                )}
                <button
                  name="done"
                  value={x.completed_at ? "no" : "yes"}
                  disabled={!!g.completed_at || x.closed}
                  className="flex gap-3 text-left items-center"
                  aria-pressed={!!x.completed_at}
                >
                  {x.completed_at ? (
                    <CheckCircle2 className="shrink-0 text-[#687750]" />
                  ) : (
                    <Circle className="shrink-0 text-[#ac7d72]" />
                  )}
                  <span className={x.completed_at ? "line-through" : ""}>
                    {x.title}
                    <small className="block">
                      {x.cid ? "Stella · " : ""}
                      {x.closed ? "Closed · " : ""}
                      {x.due_date && day(x.due_date)}
                    </small>
                  </span>
                </button>
              </SafeForm>
            ))}
            {!g.completed_at && (
              <SafeForm action={changeTarget} clear className="space-y-2">
                {hidden}
                <input
                  className="ui-input"
                  required
                  name="title"
                  maxLength={180}
                  placeholder="Add a milestone"
                  aria-label="Milestone"
                />
                <div className="flex gap-2 flex-wrap">
                  <input
                    className="ui-input flex-1 min-w-36"
                    type="date"
                    name="due"
                    aria-label="Due date"
                  />
                  <button className="ui-btn-secondary" name="op" value="add">
                    Add step
                  </button>
                </div>
              </SafeForm>
            )}
            <SafeForm action={changeTarget}>
              {hidden}
              <button
                className="ui-link"
                name="op"
                value={g.completed_at ? "reopen" : "finish"}
              >
                {g.completed_at ? "Reopen target" : "Mark target achieved"}
              </button>
            </SafeForm>
          </section>
          <section className={cbox}>
            <h2 className={heading}>Consultation history</h2>
            {!cases.length && (
              <p>Your requests and session reports will appear here.</p>
            )}
            {cases.map((c) => (
              <Link
                className="block ui-link"
                href={"/customer/consultations/" + c.id}
                key={c.id}
              >
                #{c.round_no} · {day(c.created_at)} · {c.status}
                {c.report ? " · View report" : ""} →
              </Link>
            ))}
          </section>
        </div>
        <div className="space-y-5 min-w-0">
          <details className={cbox} open={!g.outcome}>
            <summary className="cursor-pointer font-display text-2xl">
              My target details
            </summary>
            <SafeForm action={changeTarget} className="space-y-3">
              {hidden}
              {[
                ["baseline", "Where am I today?"],
                ["outcome", "What will success look like in numbers?"],
                ["motivation", "Why does this matter?"],
                ["obstacle", "What might get in the way?"],
                ["next_action", "My next step"],
              ].map(([key, label]) => (
                <label className="block" key={key}>
                  {label}
                  <textarea
                    className="ui-input"
                    name={key}
                    maxLength={key === "next_action" ? 250 : 700}
                    defaultValue={g[key] || ""}
                  />
                </label>
              ))}
              <label className="block">
                Target date
                <input
                  className="ui-input"
                  name="target_date"
                  type="date"
                  defaultValue={
                    g.target_date
                      ? new Date(g.target_date).toISOString().slice(0, 10)
                      : ""
                  }
                />
              </label>
              <label className="block">
                <input
                  type="checkbox"
                  name="reminders"
                  defaultChecked={g.reminders}
                />{" "}
                Remind me about check-ins and due dates
              </label>
              {g.case_id && (
                <label className="block">
                  <input
                    type="checkbox"
                    name="share"
                    defaultChecked={g.share_progress}
                  />{" "}
                  Share progress, check-in status and overdue flags with Ella’s
                  coaching team
                </label>
              )}
              <button className="ui-btn" name="op" value="edit">
                Save details
              </button>
            </SafeForm>
          </details>
          <section className={cbox + " scroll-mt-24"} id="checkin">
            <h2 className={heading}>
              <ChartNoAxesCombined /> Weekly check-in
            </h2>
            <p>
              {g.reviewed
                ? "Progress reflects your latest check-in on " +
                  day(g.reviewed) +
                  "."
                : "Progress uses completed steps until your first check-in."}
            </p>
            {reviews
              .slice()
              .reverse()
              .map((x) => (
                <div className="flex items-center gap-2 text-xs" key={x.id}>
                  <span>{day(x.created_at)}</span>
                  <div className="flex-1 bg-[#f6e8df] rounded-full">
                    <div
                      className="rounded-full h-2"
                      style={{
                        width: x.percent + "%",
                        background: x.blocked ? "#a14c59" : "#687750",
                      }}
                    />
                  </div>
                  {x.percent}% {x.blocked ? "· Stuck" : ""}
                </div>
              ))}
            {!g.completed_at && (
              <SafeForm
                action={changeTarget}
                className="space-y-3"
                key={reviews[0]?.id || "new"}
              >
                {hidden}
                <label className="block">
                  How far along are you? (%)
                  <input
                    className="ui-input"
                    name="percent"
                    type="number"
                    min="0"
                    max="100"
                    required
                    defaultValue={g.progress}
                  />
                </label>
                <select
                  className="ui-input"
                  name="status"
                  aria-label="Progress status"
                  defaultValue={g.blocked ? "blocked" : "ok"}
                >
                  <option value="ok">On track</option>
                  <option value="blocked">I’m stuck</option>
                </select>
                <textarea
                  name="note"
                  className="ui-input"
                  placeholder="Private journal · What worked? What will you try next?"
                  maxLength={4000}
                />
                <p className="text-xs">
                  {g.share_progress
                    ? "Stella can see your progress and status. Your note stays private."
                    : "This check-in is private."}
                </p>
                <button className="ui-btn" name="op" value="review">
                  Save check-in
                </button>
              </SafeForm>
            )}
          </section>
          <section className={cbox}>
            <h2 className={heading}>
              <LockKeyhole /> Journal
            </h2>
            {entries.map((e) => (
              <p key={e.id}>
                <Link className="ui-link" href={"/customer/journal/" + e.id}>
                  {e.title || "Reflection"} · {day(e.created_at)}{" "}
                  {e.shared_at ? "· Shared" : ""}
                </Link>
              </p>
            ))}
            <Link href="/customer/journal" className="ui-link">
              Open journal →
            </Link>
          </section>
        </div>
      </div>
    </main>
  );
}
