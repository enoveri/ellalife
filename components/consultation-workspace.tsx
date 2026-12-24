import { CaseHero } from "./consultation-hero";
import { SaveForm, ConsultationDesk } from "./consultation-controls";
import { Send, Paperclip, ArrowUpRight } from "lucide-react";
import { TargetReport } from "./target-report";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db, date } from "@/lib/programs";
import { cbox, cin, primary, secondary, statuses } from "@/lib/consultations";
import {
  memberMessage,
  toggleStep,
  respondAppointment,
} from "@/app/customer/consultations/actions";
import {
  claim,
  updateStatus,
  reply,
  addStep,
  proposeMeeting,
  manageMeeting,
  setFee,
} from "@/app/studio/consultations/actions";
import { PaymentPanel } from "@/components/payment-panel";
import { AddToCalendar, JoinLink } from "@/components/add-to-calendar";
import { appointmentEvent, httpsOnly } from "@/lib/calendar";
import { latestPayment, ugx } from "@/lib/payments";
import { meetingTime } from "@/lib/consultation-about";
import {
  ArrowLeft,
  CheckCircle2,
  CalendarDays,
  LockKeyhole,
  Phone,
  UserRound,
  ClipboardList,
} from "lucide-react";
export async function ConsultationWorkspace({
  id,
  userId,
  admin,
}: {
  id: string;
  userId: string;
  admin: boolean;
}) {
  const s = db(),
    c = (
      await s`select c.*,p.display_name,p.phone,advisor.display_name as advisor from ella.goal_consultations c left join ella.profiles p on p.user_id=c.user_id left join ella.profiles advisor on advisor.user_id=c.assigned_to where c.id=${id}::uuid and (${admin} or c.user_id=${userId}::uuid)`
    )[0];
  if (!c) notFound();
  const [messages, steps, meetings, payment, myRoom] = await Promise.all([
    s`select author_role,body,kind,created_at,id,attachment_name from ella.consultation_messages where consultation_id=${id}::uuid order by created_at desc limit 150`,
    s`select * from ella.consultation_actions where consultation_id=${id}::uuid order by created_at`,
    s`select * from ella.consultation_appointments where consultation_id=${id}::uuid order by starts_at`,
    latestPayment("consultation", id, String(c.user_id)),
    admin
      ? s`select meeting_url from ella.profiles where user_id=${userId}::uuid`
      : Promise.resolve([]),
  ]);
  const room = httpsOnly(myRoom[0]?.meeting_url);
  const fee = c.fee_ugx == null ? null : Number(c.fee_ugx),
    feeLocked =
      payment?.status === "Submitted" || payment?.status === "Confirmed";
  const done = steps.filter((x) => x.completed_at).length,
    closed = c.status === "Closed",
    hidden = <input type="hidden" name="consultation" value={id} />;
  const live = meetings.find(
    (m) =>
      !["Completed", "Cancelled"].includes(m.status) &&
      new Date(m.ends_at).getTime() > Date.now(),
  );
  // A meeting whose time went by without an answer, or without being marked completed.
  const missed =
    live || closed
      ? undefined
      : meetings.findLast(
          (m) =>
            !["Completed", "Cancelled"].includes(m.status) &&
            (admin || m.status !== "Confirmed"),
        );
  const day = (x: unknown) =>
    new Date(String(x)).toLocaleDateString("en-GB", {
      timeZone: "Africa/Kampala",
      dateStyle: "long",
    });
  const more =
    c.barriers ||
    c.goal_next_action ||
    c.goal_target_date ||
    c.context.length > 260 ||
    c.desired_support.length > 260;
  const name = c.display_name || "Ella member",
    first = c.display_name ? name.trim().split(/\s+/)[0] : "this member",
    phone = String(c.phone || "").replace(/[^\d+]/g, "");
  return (
    <section className="cs-shell">
      <Link
        className="cs-back"
        href={admin ? "/studio/consultations" : "/customer/consultations"}
      >
        <ArrowLeft size={16} />
        Consultations
      </Link>
      <CaseHero>
        <p className="cs-kicker">
          <LockKeyhole size={13} /> {c.category} · #{c.round_no}
        </p>
        {admin ? (
          <>
            <h1>{name}</h1>
            <p className="cs-topic">{c.goal_title}</p>
          </>
        ) : (
          <>
            <h1>{c.goal_title}</h1>
            <p>With {c.advisor || "Ella’s coaching team"}</p>
          </>
        )}
        <div className="cs-pills">
          <a href="#details">
            <span>{c.status}</span>
          </a>
          <span>{c.preferred_format}</span>
          <span>
            {steps.length
              ? done + " / " + steps.length + " steps"
              : "No steps yet"}
          </span>
          {fee !== null && (
            <span>
              {ugx(fee)} · {payment?.status || "Due"}
            </span>
          )}
        </div>
      </CaseHero>
      {live && (
        <a href="#sessions" className="cs-next">
          <CalendarDays size={17} />
          <span>
            <strong>{live.status}</strong>
            {meetingTime(live.starts_at, live.ends_at)} · {live.venue}
          </span>
          <ArrowUpRight size={15} />
        </a>
      )}
      {missed && (
        <a href="#sessions" className="cs-next">
          <CalendarDays size={17} />
          <span>
            <strong>
              {missed.status === "Confirmed"
                ? "Did this meeting happen? Mark it completed"
                : admin
                  ? "Passed without an answer. Suggest a new time"
                  : "This time has passed. See your options"}
            </strong>
            {meetingTime(missed.starts_at, missed.ends_at)} · {missed.venue}
          </span>
          <ArrowUpRight size={15} />
        </a>
      )}
      <section className="cs-reason" aria-labelledby="reason">
        <h2 id="reason">{admin ? "Why " + first + " asked" : "What you shared"}</h2>
        <p className="cs-why">{c.context}</p>
        <h3>{admin ? "What would help" : "The support you asked for"}</h3>
        <p className="cs-why">{c.desired_support}</p>
        {more && (
          <details>
            <summary>{admin ? "Everything " + first + " shared" : "Show everything"}</summary>
            <dl>
              {c.barriers && (
                <div>
                  <dt>What gets in the way</dt>
                  <dd>{c.barriers}</dd>
                </div>
              )}
              {c.goal_next_action && (
                <div>
                  <dt>Original next action</dt>
                  <dd>{c.goal_next_action}</dd>
                </div>
              )}
              {c.goal_target_date && (
                <div>
                  <dt>Target date</dt>
                  <dd>{day(c.goal_target_date)}</dd>
                </div>
              )}
            </dl>
          </details>
        )}
      </section>
      <div className="cs-links">
        {admin ? (
          <>
            <Link href={"/studio/clients/" + c.user_id}>
              <UserRound size={15} />
              Profile
            </Link>
            {phone && (
              <a href={"tel:" + phone}>
                <Phone size={15} />
                Call
              </a>
            )}
            <a href="#details">
              {c.assigned_to ? "Manage case" : "Take consultation"}
            </a>
          </>
        ) : (
          <Link href={"/customer/targets/" + c.goal_id}>Open target →</Link>
        )}
        {c.report && <a href="#report">View report →</a>}
        {steps.length > 0 && (
          <a href="#plan">
            Action plan · {done}/{steps.length}
          </a>
        )}
        {!admin &&
          !closed &&
          !live &&
          c.preferred_format !== "Written guidance" && (
            <a href="#sessions">Booking →</a>
          )}
      </div>
      <div className="cs-main">
          <ConsultationDesk
            key={id}
            scope={userId + ":" + id}
            initial={
              !admin &&
              fee !== null &&
              payment?.status !== "Confirmed" &&
              !closed
                ? 4
                : !admin && live?.status === "Proposed"
                  ? 2
                  : 0
            }
          >
            <div className="cs-thread">
              <div className="cs-row">
                <h2>Conversation</h2>
                <Link className="cs-back" href={"/chats/consultation/" + id}>
                  <Paperclip size={15} /> Full chat
                </Link>
              </div>
              <div
                className="cs-messages"
                role="log"
                aria-label="Private conversation"
              >
                {messages.length === 150 && (
                  <Link href={"/chats/consultation/" + id}>
                    Earlier messages →
                  </Link>
                )}
                {!messages.length && (
                  <p className="cs-empty">
                    Start the conversation here. Only the member and Ella’s
                    coaching team can read it.
                  </p>
                )}
                {messages
                  .slice()
                  .reverse()
                  .map((m) =>
                    m.kind === "Status" ? (
                      <p className="cs-event" key={m.id}>
                        {m.body} · {date(m.created_at)}
                      </p>
                    ) : (
                      <article
                        key={m.id}
                        data-mine={(m.author_role === "Ella") === admin}
                      >
                        <strong>
                          {m.author_role === "Ella"
                            ? "Ella"
                            : c.display_name || "Member"}
                        </strong>
                        <p>{m.body}</p>
                        {m.attachment_name && (
                          <Link
                            className="underline"
                            href={"/chats/consultation/" + id}
                          >
                            {m.attachment_name}
                          </Link>
                        )}
                        <small>{date(m.created_at)}</small>
                      </article>
                    ),
                  )}
              </div>
              {closed ? (
                <p>This conversation is closed.</p>
              ) : (
                <SaveForm
                  action={admin ? reply : memberMessage}
                  draft="message"
                  success="Reply sent"
                  clear
                >
                  {hidden}
                  <div className="cs-compose">
                    <textarea
                      name="body"
                      aria-label="Private reply"
                      placeholder="Write a private reply…"
                      rows={3}
                      required
                      maxLength={5000}
                    />
                    <button className="ui-btn">
                      <Send size={16} /> Send
                    </button>
                  </div>
                </SaveForm>
              )}
            </div>
            <div>
              <div className={cbox}>
                <h2 className="flex items-center gap-3 font-display text-[22px]">
                  <span className="ui-icon">
                    <ClipboardList size={19} />
                  </span>{" "}
                  Action plan
                </h2>
                {steps.length > 0 && (
                  <>
                    <p className="text-sm">
                      {done} of {steps.length} actions completed
                    </p>
                    <span className="ui-progress block">
                      <i
                        style={{
                          width: Math.round((done / steps.length) * 100) + "%",
                        }}
                      />
                    </span>
                  </>
                )}
                {steps.length ? (
                  steps.map((a) => (
                    <article
                      key={a.id}
                      className="border-t border-[#E8BAB9] pt-3 space-y-1"
                    >
                      <p
                        className={
                          "font-semibold text-sm " +
                          (a.completed_at ? "line-through opacity-70" : "")
                        }
                      >
                        {a.title}
                      </p>
                      {a.details && (
                        <p className="whitespace-pre-wrap break-words text-sm">
                          {a.details}
                        </p>
                      )}
                      {a.due_date && (
                        <p className="text-xs text-[#785c58]">
                          Due {String(a.due_date).slice(0, 10)}
                        </p>
                      )}
                      {admin || closed ? (
                        <p className="text-xs">
                          {a.completed_at ? "Completed" : "Pending"}
                        </p>
                      ) : (
                        <form action={toggleStep}>
                          {hidden}
                          <input type="hidden" name="step" value={a.id} />
                          <input
                            type="hidden"
                            name="done"
                            value={a.completed_at ? "no" : "yes"}
                          />
                          <button className="flex items-center gap-2 min-h-11 text-sm font-medium text-[#9D4455]">
                            <CheckCircle2 size={18} />
                            {a.completed_at
                              ? "Mark incomplete"
                              : "Mark complete"}
                          </button>
                        </form>
                      )}
                    </article>
                  ))
                ) : (
                  <p className="text-sm text-[#785c58]">
                    {admin
                      ? "Add a practical next step for the member."
                      : "Stella’s recommended steps will appear here."}
                  </p>
                )}
                {admin && !closed && (
                  <SaveForm
                    success="Action added"
                    draft="step"
                    clear
                    action={addStep}
                    className="space-y-2 border-t border-[#E8BAB9] pt-3"
                  >
                    {hidden}
                    <input
                      name="title"
                      className={cin}
                      placeholder="Action title"
                      required
                      maxLength={150}
                    />
                    <textarea
                      name="details"
                      className={cin}
                      placeholder="Practical instructions or resource links"
                      maxLength={2000}
                    />
                    <label className="text-xs">
                      Due date (optional)
                      <input name="due" type="date" className={cin} />
                    </label>
                    <button className={primary}>Add action</button>
                  </SaveForm>
                )}
              </div>
            </div>
            <div>
              <div className={cbox}>
                <h2 className="flex items-center gap-3 font-display text-[22px]">
                  <span className="ui-icon">
                    <CalendarDays size={19} />
                  </span>{" "}
                  Appointments
                </h2>
                {!admin && <TargetReport c={c} admin={false} booking />}
                {!meetings.length && (
                  <p className="text-sm text-[#785c58]">
                    No appointments proposed yet.
                  </p>
                )}
                {meetings.map((m) => (
                  <article
                    key={m.id}
                    className="border-t border-[#E8BAB9] pt-3 space-y-2 first-of-type:border-t-0 first-of-type:pt-0"
                  >
                    <strong className="text-sm">{m.status}</strong>
                    {["Proposed", "Reschedule requested"].includes(m.status) &&
                      (new Date(m.ends_at).getTime() < Date.now() ? (
                        <p className="text-sm text-[#785c58]">
                          {admin
                            ? "This time passed without being agreed. Suggest a new one below."
                            : "This time has passed. Send Ella a message to agree on a new one."}
                        </p>
                      ) : m.status === "Reschedule requested" ? (
                        <p className="text-sm text-[#785c58]">
                          {admin
                            ? "The member asked for another time. Suggest one below, or wait for them to choose from your calendar."
                            : "You asked for another time. Choose one from the calendar above, or wait for Ella to suggest one."}
                        </p>
                      ) : null)}
                    <p className="text-sm">
                      {date(m.starts_at)}
                      <br /> {m.venue}
                    </p>
                    {m.status === "Confirmed" && (
                      <>
                        <JoinLink
                          url={m.meeting_url}
                          start={m.starts_at}
                          end={m.ends_at}
                          label="Join online meeting"
                        />
                        <AddToCalendar
                          kind="appointment"
                          id={String(m.id)}
                          event={appointmentEvent(
                            {
                              ...m,
                              goal_title: c.goal_title,
                              display_name: c.display_name,
                            },
                            admin,
                          )}
                        />
                      </>
                    )}
                    {!closed &&
                      !admin &&
                      ["Proposed", "Confirmed"].includes(m.status) &&
                      new Date(m.starts_at).valueOf() > Date.now() && (
                        <form
                          action={respondAppointment}
                          className="flex flex-wrap gap-2"
                        >
                          {hidden}
                          <input
                            type="hidden"
                            name="appointment"
                            value={m.id}
                          />
                          {m.status === "Proposed" && (
                            <button
                              name="decision"
                              value="Confirmed"
                              className={primary}
                            >
                              Confirm
                            </button>
                          )}
                          <button
                            name="decision"
                            value="Reschedule requested"
                            className={secondary}
                          >
                            Request another time
                          </button>
                        </form>
                      )}
                    {admin &&
                      !["Cancelled", "Completed"].includes(m.status) && (
                        <SaveForm
                          success="Appointment updated"
                          action={manageMeeting}
                          className="flex flex-wrap gap-2"
                        >
                          {hidden}
                          <input
                            type="hidden"
                            name="appointment"
                            value={m.id}
                          />
                          {m.status === "Confirmed" &&
                            new Date(m.starts_at).valueOf() <= Date.now() && (
                              <button
                                name="status"
                                value="Completed"
                                className={primary}
                              >
                                Mark completed
                              </button>
                            )}
                          <button
                            name="status"
                            value="Cancelled"
                            className={secondary}
                          >
                            Cancel
                          </button>
                          {m.status !== "Proposed" &&
                            new Date(m.starts_at).valueOf() > Date.now() && (
                              <button
                                name="status"
                                value="Reopen"
                                className={secondary}
                              >
                                Cancel and offer this time to others
                              </button>
                            )}
                        </SaveForm>
                      )}
                  </article>
                ))}
                {admin && !closed && (
                  <SaveForm
                    success="Appointment proposed"
                    draft="meeting"
                    clear
                    action={proposeMeeting}
                    className="space-y-2 border-t border-[#E8BAB9] pt-3"
                  >
                    {hidden}
                    <label className="block text-sm">
                      Propose time (East Africa Time)
                      <input
                        name="start"
                        type="datetime-local"
                        required
                        className={cin}
                      />
                    </label>
                    <label className="block text-sm">
                      Duration in minutes
                      <input
                        name="minutes"
                        type="number"
                        min={15}
                        max={180}
                        defaultValue={30}
                        required
                        className={cin}
                      />
                    </label>
                    <input
                      name="venue"
                      className={cin}
                      placeholder="Physical location, Google Meet or Zoom"
                      defaultValue={room ? "Online" : ""}
                      required
                    />
                    <input
                      name="url"
                      type="url"
                      className={cin}
                      placeholder="Meeting link (optional)"
                      defaultValue={room || ""}
                    />
                    {!room && (
                      <p className="text-xs text-[#785c58]">
                        Tip: save your Zoom or Google Meet room in{" "}
                        <Link
                          href="/studio/profile#meeting-link"
                          className="underline"
                        >
                          your profile
                        </Link>{" "}
                        to fill this in automatically.
                      </p>
                    )}
                    <button className={primary}>Propose appointment</button>
                  </SaveForm>
                )}
              </div>
            </div>
            <div>
              <TargetReport c={c} admin={admin} />
              {!admin && !c.report && (
                <p className="cs-empty">
                  Your consultation report will appear here when Stella shares
                  it.
                </p>
              )}
            </div>
            <div className="space-y-4">
              {!admin && fee !== null && (!closed || payment) && (
                <div className={cbox}>
                  <h2 className="font-display text-[22px]">Payment</h2>
                  <p className="text-sm">
                    Ella has requested {ugx(fee)} for this consultation.
                  </p>
                  {closed ? (
                    <p className="text-sm">
                      {payment?.status === "Confirmed"
                        ? "Paid ✓"
                        : "This consultation is closed."}
                    </p>
                  ) : (
                    <PaymentPanel
                      kind="consultation"
                      refId={id}
                      userId={userId}
                      amount={fee}
                    />
                  )}
                </div>
              )}
              {admin && (
                <div className={cbox}>
                  <h2 className="font-display text-[22px]">Case management</h2>
                  {!c.assigned_to && !closed && (
                    <SaveForm success="Consultation assigned" action={claim}>
                      {hidden}
                      <button className={primary}>
                        Take this consultation
                      </button>
                    </SaveForm>
                  )}
                  <SaveForm
                    success="Status updated"
                    action={updateStatus}
                    className="space-y-2"
                  >
                    {hidden}
                    <label className="block text-sm">
                      Status
                      <select
                        key={c.status}
                        name="status"
                        className={cin}
                        defaultValue={c.status}
                      >
                        {statuses.map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <button className={secondary}>Update status</button>
                  </SaveForm>
                  <div className="space-y-2 border-t border-[#E8BAB9] pt-3">
                    <h3 className="font-semibold text-sm">Fee</h3>
                    <p className="text-sm">
                      {fee === null
                        ? "No fee requested."
                        : ugx(fee) +
                          " · " +
                          (payment?.status === "Confirmed"
                            ? "Paid"
                            : payment?.status === "Submitted"
                              ? "payment awaiting confirmation"
                              : payment?.status === "Rejected"
                                ? "last payment not received"
                                : "not paid yet")}
                      {payment?.status === "Submitted" && (
                        <>
                          {" "}
                          ·{" "}
                          <Link className="underline" href="/studio/payments">
                            Review in Payments
                          </Link>
                        </>
                      )}
                    </p>
                    {!feeLocked && !closed && (
                      <>
                        <Link
                          className="ui-link"
                          href="/studio/pricing#consultation"
                        >
                          Set standard consultation price
                        </Link>
                        <details>
                          <summary>Override fee for this request only</summary>
                          <SaveForm
                            success="Fee updated"
                            action={setFee}
                            className="flex flex-wrap gap-2"
                          >
                            {hidden}
                            <input
                              key={fee}
                              name="fee"
                              inputMode="numeric"
                              className={cin + " min-w-0 flex-1"}
                              defaultValue={fee ?? ""}
                              placeholder="Fee in UGX (blank = free)"
                            />
                            <button className={secondary}>
                              {fee === null ? "Request payment" : "Update fee"}
                            </button>
                          </SaveForm>
                        </details>
                      </>
                    )}
                  </div>
                </div>
              )}
              <p>Advisor · {c.advisor || "Awaiting assignment"}</p>
              {!admin && fee === null && <p>No fee requested.</p>}
              <p className="text-xs">
                Goal consultations provide guidance and accountability. Seek a
                qualified professional for medical, legal or financial advice.
              </p>
            </div>
          </ConsultationDesk>
      </div>
    </section>
  );
}
