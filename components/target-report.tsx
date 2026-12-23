import { SaveForm } from "./consultation-controls";
import Link from "next/link";
import { publishReport } from "@/app/studio/accountability/actions";
import { db } from "@/lib/programs";
import { BookingButton } from "./booking-button";
import { canBook, group } from "@/lib/target-state";
type Row = Record<string, any>;
export function Report({ c }: { c: Row }) {
  return (
    <article className="rounded-2xl bg-[#f6eee4] p-4 space-y-2 whitespace-pre-wrap break-words">
      <h3 className="font-display text-xl">Stella’s report</h3>
      <p>{c.report}</p>
      {c.commitments && (
        <p>
          <strong>Agreed actions</strong>
          {"\n"}
          {c.commitments}
        </p>
      )}
      {c.resource_url && (
        <p>
          <a
            className="ui-link"
            href={c.resource_url}
            target="_blank"
            rel="noreferrer"
          >
            {c.resource_title || "Open resource"} ↗
          </a>
        </p>
      )}
      {c.recommendation && (
        <p>
          <Link className="ui-link" href={"/programs/" + c.recommended_program}>
            Explore {c.recommendation} →
          </Link>
        </p>
      )}
      {c.follow_up && (
        <p>Follow-up · {new Date(c.follow_up).toISOString().slice(0, 10)}</p>
      )}
    </article>
  );
}
export async function TargetReport({
  c,
  admin,
  booking = false,
}: {
  c: Row;
  admin: boolean;
  booking?: boolean;
}) {
  const s = db(),
    [g] =
      await s`select case_id,share_progress,case when share_progress then progress end as progress,case when share_progress then last_activity end as last_activity,case when share_progress then blocked end as blocked,case when share_progress then overdue end as overdue,case when share_progress then reviewed end as reviewed,case when share_progress or not ${admin} then completed_at end as completed_at,meeting,payment,fee_ugx,preferred_format,can_request,status,follow_due,reported_at from ella.target_summary where id=${c.goal_id}::uuid and user_id=${c.user_id}::uuid`;
  const programs =
    !booking && (admin || c.recommended_program)
      ? await s`select id,title from ella.programs where published order by title`
      : [];
  return (
    <div className="space-y-3">
      {booking && !admin && (
        <div className="flex flex-wrap gap-4 items-center">
          <Link className="ui-link" href={"/customer/targets/" + c.goal_id}>
            ← Open target & progress
          </Link>
          {g?.case_id === c.id && canBook(g) && (
            <BookingButton consultation={c.id} />
          )}
        </div>
      )}
      {admin && g?.case_id === c.id && (
        <Link className="ui-link" href="/studio/accountability">
          {group(g)} ·{" "}
          {g.share_progress ? g.progress + "%" : "Progress private"} →
        </Link>
      )}
      {!booking && c.report && (
        <Report
          c={{
            ...c,
            recommendation: programs.find((p) => p.id === c.recommended_program)
              ?.title,
          }}
        />
      )}
      {admin && (
        <details open={!c.report} className="ui-card p-4">
          <summary className="cursor-pointer font-semibold">
            {c.report ? "Update shared report" : "Write consultation report"}
          </summary>
          <SaveForm
            success="Report shared"
            draft="report"
            action={publishReport}
            className="space-y-3 mt-4"
          >
            <input type="hidden" name="consultation" value={c.id} />
            <label className="block">
              Summary & recommendations
              <textarea
                rows={4}
                className="ui-input"
                name="report"
                maxLength={5000}
                required
                defaultValue={c.report || ""}
              />
            </label>
            <label className="block">
              Agreed actions
              <textarea
                name="commitments"
                className="ui-input"
                maxLength={2000}
                defaultValue={c.commitments || ""}
              />
            </label>
            <p>Use the action plan below to assign trackable steps.</p>
            <label className="block">
              Suggested follow-up date
              <input
                className="ui-input"
                type="date"
                name="follow"
                defaultValue={
                  c.follow_up
                    ? new Date(c.follow_up).toISOString().slice(0, 10)
                    : ""
                }
              />
            </label>
            <select
              className="ui-input"
              aria-label="Recommend a programme"
              name="program"
              defaultValue={c.recommended_program || ""}
            >
              <option value="">No programme recommendation</option>
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <input
              className="ui-input"
              name="resource"
              defaultValue={c.resource_title || ""}
              placeholder="Resource title"
            />
            <input
              className="ui-input"
              type="url"
              pattern="https://.*"
              name="url"
              defaultValue={c.resource_url || ""}
              placeholder="https://…"
            />
            <button className="ui-btn">Share report with member</button>
          </SaveForm>
        </details>
      )}
    </div>
  );
}
