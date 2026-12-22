"use client";
import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, X, CheckCircle } from "lucide-react";
import Link from "next/link";
import { availability, book } from "@/app/programs/booking";
import { SlotCalendar, dayOf, times, type Slot } from "./slot-calendar";
export function BookingButton({
  program,
  admin,
}: {
  program: string;
  admin: boolean;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const [ready, mount] = useState(false),
    [slots, set] = useState<Slot[]>([]),
    [day, pick] = useState(""),
    [choice, select] = useState<Slot>(),
    [pending, busy] = useState(false),
    [message, say] = useState(""),
    [id, confirm] = useState("");
  useEffect(() => mount(true), []);
  async function reload() {
    busy(true);
    select(undefined);
    try {
      const rows = await availability(program);
      set(rows);
      pick(rows.length ? dayOf(rows[0].start) : "");
    } catch {
      say("Could not load times. Close and try again.");
      set([]);
    } finally {
      busy(false);
    }
  }
  if (!ready) return null;
  const today = dayOf(new Date().toISOString());
  return createPortal(
    <>
      {admin ? (
        <Link className="book-stella" href="/studio/calendar">
          <CalendarDays size={19} />
          Stella’s calendar
        </Link>
      ) : (
        <button
          className="book-stella"
          onClick={() => {
            modal.current?.showModal();
            say("");
            confirm("");
            reload();
          }}
        >
          <CalendarDays size={19} />
          Book 1:1 with Stella
        </button>
      )}
      <dialog ref={modal} className="stella-modal" aria-labelledby="book-title">
        <div className="month-bar">
          <h2 id="book-title" className="font-display text-2xl">
            One-on-one with Stella
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => modal.current?.close()}
          >
            <X />
          </button>
        </div>
        <p role="status">{message}</p>
        {id ? (
          <div className="space-y-4">
            <CheckCircle />
            <p>
              Confirmed for {day} at {choice && times(choice)} EAT. Your
              appointment is on the Ella calendar.
            </p>
            <Link className="ui-btn" href={"/customer/consultations/" + id}>
              View appointment and calendar options
            </Link>
            <button className="ui-link" onClick={() => modal.current?.close()}>
              Continue learning
            </button>
          </div>
        ) : pending ? (
          <p>Just a moment…</p>
        ) : !slots.length ? (
          <div className="space-y-4">
            <p>
              Stella has no open times right now. You can send a private request
              instead.
            </p>
            <Link href="/customer/consultations/new" className="ui-btn">
              Request a consultation
            </Link>
          </div>
        ) : (
          <div className="schedule-layout">
            <SlotCalendar
              slots={slots}
              day={day}
              today={today}
              select={(d) => {
                pick(d);
                select(undefined);
              }}
            />
            <div className="space-y-3">
              <strong>{day} · Kampala</strong>
              <div className="slot-options">
                {slots
                  .filter((s) => dayOf(s.start) === day)
                  .map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      aria-pressed={s.id === choice?.id}
                      onClick={() => select(s)}
                    >
                      {times(s)} · {s.venue}
                    </button>
                  ))}
              </div>
              {choice && (
                <form
                  className="space-y-3"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    busy(true);
                    say("");
                    try {
                      const result = await book(f);
                      if (result.id) confirm(result.id);
                      else {
                        say(result.error || "Try another time.");
                        await reload();
                      }
                    } catch {
                      say(
                        "Could not verify the booking. Check My consultations before retrying.",
                      );
                    } finally {
                      busy(false);
                    }
                  }}
                >
                  <input type="hidden" name="slot" value={choice.id} />
                  <input type="hidden" name="program" value={program} />
                  <p>
                    Your local time ·{" "}
                    {new Date(choice.start).toLocaleDateString()} ·{" "}
                    {times(choice, true)}
                  </p>
                  <label>
                    What would you like to discuss?
                    <textarea
                      className="ui-input"
                      name="topic"
                      required
                      maxLength={1000}
                    />
                  </label>
                  <label className="block text-sm">
                    <input type="checkbox" name="consent" required /> Save this
                    as a goal and share my topic privately with Stella’s
                    coaching team.
                  </label>
                  <button className="ui-btn" disabled={pending}>
                    Confirm booking
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </dialog>
    </>,
    document.body,
  );
}
