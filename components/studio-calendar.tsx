"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { changeSlots } from "@/app/studio/calendar/actions";
import { dayOf, SlotCalendar, times, type Slot } from "./slot-calendar";
export function StudioCalendar({
  slots,
  today,
  meeting,
}: {
  slots: Slot[];
  today: string;
  meeting: string;
}) {
  const [day, pick] = useState(today),
    [pending, busy] = useState(false),
    [msg, say] = useState("");
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) router.refresh();
    };
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);
  async function send(f: FormData) {
    busy(true);
    try {
      say(await changeSlots(f));
      router.refresh();
    } catch {
      say("Could not save. Check the calendar and try again.");
    } finally {
      busy(false);
    }
  }
  const items = slots.filter((s) => dayOf(s.start) === day);
  const entries = slots.map((s) =>
    s.kind === "Open" &&
    slots.some((a) => a.kind !== "Open" && a.start < s.end && a.end > s.start)
      ? { ...s, kind: "Blocked" }
      : s,
  );
  return (
    <div className="schedule-layout studio-schedule">
      <div className="space-y-4">
        <SlotCalendar
          admin
          day={day}
          today={today}
          slots={entries}
          select={(d) => {
            pick(d);
            say("");
          }}
        />
        <h2 className="font-display text-2xl">{day}</h2>
        {!items.length && <p>No times scheduled.</p>}
        {entries
          .filter((s) => dayOf(s.start) === day)
          .map((s) => (
            <article key={s.id} className="ui-card p-4">
              <strong>
                {times(s)} · {s.kind}
              </strong>
              <p>{s.venue}</p>
              {s.href ? (
                <Link className="ui-link" href={s.href}>
                  View details
                </Link>
              ) : (
                <button
                  className="ui-link"
                  disabled={pending}
                  onClick={() => {
                    const f = new FormData();
                    f.set("remove", s.id);
                    send(f);
                  }}
                >
                  Remove availability
                </button>
              )}
            </article>
          ))}
      </div>
      <form
        className="ui-card space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          send(new FormData(e.currentTarget));
        }}
      >
        <h2 className="font-display text-2xl">Add availability</h2>
        <p>
          Select a day on the calendar. Remove an open time and add a
          replacement to change it.
        </p>
        <strong className="block">{day} · East Africa Time</strong>
        <input type="hidden" name="day" value={day} />
        <label className="block">
          Start time
          <input
            type="time"
            className="ui-input"
            name="time"
            required
            defaultValue="10:00"
          />
        </label>
        <label className="block">
          Session duration
          <select name="minutes" className="ui-input" defaultValue="30">
            {[15, 30, 45, 60, 90, 120].map((n) => (
              <option key={n} value={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Consecutive slots
          <input
            className="ui-input"
            type="number"
            min="1"
            max="12"
            defaultValue={1}
            name="count"
            required
          />
        </label>
        <label className="block">
          Location or platform
          <input
            className="ui-input"
            name="venue"
            defaultValue={meeting ? "Online" : ""}
            placeholder="e.g. Kampala or Google Meet"
            required
            maxLength={250}
          />
        </label>
        <label className="block">
          Meeting link for online sessions
          <input
            className="ui-input"
            type="url"
            name="url"
            defaultValue={meeting}
            placeholder="https://"
            maxLength={1500}
          />
        </label>
        <small>
          Only confirmed participants see the meeting link. Leave blank for
          in-person sessions.
        </small>
        <button className="ui-btn w-full" disabled={pending || day < today}>
          {pending ? "Saving…" : "Publish times"}
        </button>
        <p role="status">{msg}</p>
      </form>
    </div>
  );
}
