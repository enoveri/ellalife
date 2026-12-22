"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  CalendarDays,
  Clock3,
  Pencil,
  ArrowUpRight,
  Plus,
  X,
  Trash2,
  LockKeyhole,
} from "lucide-react";
import { EventOverride } from "./google-connection";
import { changeSlots } from "@/app/studio/calendar/actions";
import { SlotCalendar, dayOf, times, type Slot } from "./slot-calendar";

const clock = (mins: number) =>
  String(Math.floor(mins / 60)).padStart(2, "0") +
  ":" +
  String(mins % 60).padStart(2, "0");
const label = (d: string) =>
  new Date(d + "T12:00Z").toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
type Draft = { time: string; slot?: Slot };
export function StudioCalendar({
  slots,
  today,
  meeting,
}: {
  slots: Slot[];
  today: string;
  meeting: string;
}) {
  const router = useRouter(),
    panel = useRef<HTMLElement>(null),
    modal = useRef<HTMLDialogElement>(null);
  const [day, pick] = useState(today),
    [full, expand] = useState(false),
    [pending, busy] = useState(false),
    [message, say] = useState(""),
    [draft, edit] = useState<Draft>(),
    [error, warn] = useState(""),
    [remove, ask] = useState(false),
    [now, tick] = useState(0);
  const [defaults, remember] = useState({
    minutes: 30,
    venue: meeting ? "Online" : "",
    url: meeting,
  });
  useEffect(() => {
    const refresh = () => {
      tick(Date.now());
      if (!document.hidden) router.refresh();
    };
    tick(Date.now());
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [router]);
  useEffect(() => {
    if (draft) modal.current?.showModal();
  }, [draft]);
  const current = now ? dayOf(new Date(now).toISOString()) : today;
  const midnight = Date.parse(day + "T00:00:00+03:00");
  const intersects = (s: Slot, a: number, b: number) =>
    Date.parse(s.start) < b && Date.parse(s.end) > a;
  const active = slots.filter((s) => s.href || Date.parse(s.start) > now);
  const reserved = active.filter((s) => s.href && !s.ignored);
  const entries = active.map((s) =>
    !s.href &&
    reserved.some((a) => intersects(a, Date.parse(s.start), Date.parse(s.end)))
      ? { ...s, kind: "Blocked" }
      : s,
  );
  const items = entries.filter((s) =>
    intersects(s, midnight, midnight + 86400000),
  );
  // Include exact boundaries for shorter sessions and off-hour bookings.
  const from = full ? 0 : 480,
    until = full ? 1440 : 1080;
  const starts = Array.from(
    new Set([
      ...Array.from({ length: (until - from) / 30 }, (_, i) => from + i * 30),
      ...items
        .flatMap((s) => [s.start, s.end])
        .map((value) => Math.ceil((Date.parse(value) - midnight) / 60000))
        .filter((m) => m >= from && m < until),
    ]),
  ).sort((a, b) => a - b);
  function choose(d: string) {
    pick(d);
    say("");
    tick(Date.now());
    if (window.matchMedia("(max-width: 767px)").matches)
      panel.current?.scrollIntoView({ block: "start" });
    panel.current?.focus({ preventScroll: true });
  }
  function open(time: string, slot?: Slot) {
    ask(false);
    warn("");
    say("");
    edit({ time, slot });
  }
  async function save(f: FormData) {
    const target = String(f.get("day") || day);
    busy(true);
    warn("");
    try {
      const result = await changeSlots(f);
      router.refresh();
      if (
        !["Time updated.", "Availability published.", "Time removed."].includes(
          result,
        )
      ) {
        warn(result);
        return;
      }
      if (!f.has("remove") && !f.has("edit"))
        remember({
          minutes: Number(f.get("minutes")),
          venue: String(f.get("venue")),
          url: String(f.get("url")),
        });
      pick(target);
      say(result);
      modal.current?.close();
    } catch {
      warn("Could not save. Check the calendar and try again.");
    } finally {
      busy(false);
    }
  }
  const old = draft?.slot;
  return (
    <div className="schedule-layout studio-schedule">
      <div>
        <SlotCalendar
          key={day.slice(0, 7)}
          admin
          slots={entries}
          today={current}
          day={day}
          select={choose}
        />
        <div className="day-legend">
          <span>Choose a date to see its times.</span>
          <button className="ui-link" onClick={() => choose(current)}>
            Today
          </button>
        </div>
      </div>
      <section ref={panel} tabIndex={-1} className="ui-card day-panel">
        <div className="day-title">
          <div>
            <p className="ui-eyebrow">Kampala · EAT</p>
            <h2 className="font-display text-2xl" aria-live="polite">
              {label(day)}
            </h2>
          </div>
          <CalendarDays />
        </div>
        <p role="status">{message}</p>
        {items.length > 0 && (
          <div className="day-events">
            {items.map((s) => {
              if (s.kind === "Google") {
                const from =
                  dayOf(s.start) < day ? "00:00" : times(s).slice(0, 5);
                const to = dayOf(s.end) > day ? "24:00" : times(s).slice(-5);
                return (
                  <div
                    key={s.id}
                    id={"g-" + s.id}
                    className="google-event"
                    data-ignored={!!s.ignored}
                  >
                    <span>
                      <strong>
                        {from} – {to} · Google
                      </strong>
                      <small>
                        {s.ignored ? "Ignored in Ella" : "Busy"}
                        {!s.ignored &&
                        items.some(
                          (a) =>
                            a.href &&
                            a.kind !== "Google" &&
                            intersects(
                              a,
                              Date.parse(s.start),
                              Date.parse(s.end),
                            ),
                        )
                          ? " · Overlaps an Ella reservation"
                          : ""}
                      </small>
                    </span>
                    {s.canEdit && (
                      <EventOverride event={s.id} ignored={!!s.ignored} />
                    )}
                  </div>
                );
              }
              const title =
                s.kind === "Confirmed"
                  ? "Booked"
                  : s.kind === "Open"
                    ? "Available"
                    : s.kind;
              const content = (
                <>
                  <span>
                    <strong>
                      {times(s)} · {title}
                    </strong>
                    <small>{s.venue}</small>
                  </span>
                  {s.href ? <ArrowUpRight size={18} /> : <Pencil size={17} />}
                </>
              );
              return s.href ? (
                <Link className="reserved-event" href={s.href} key={s.id}>
                  {content}
                </Link>
              ) : (
                <button
                  key={s.id}
                  className={
                    s.kind === "Blocked" ? "reserved-event" : "open-event"
                  }
                  onClick={() => open(times(s).slice(0, 5), s)}
                >
                  {content}
                </button>
              );
            })}
          </div>
        )}
        {day < current ? (
          <p>
            {items.length
              ? "This day has passed."
              : "No events shown for this date."}
          </p>
        ) : (
          <>
            <div className="day-title">
              <strong>
                <Clock3 size={17} /> Start time
              </strong>
              <button className="ui-link" onClick={() => expand(!full)}>
                {full ? "08:00 – 18:00" : "All hours"}
              </button>
            </div>
            <div className="time-board">
              {starts.map((minute) => {
                const start = midnight + minute * 60000,
                  time = clock(minute);
                const here = items.filter(
                  (s) => !s.ignored && intersects(s, start, start + 1),
                );
                const event =
                  here.find((s) => s.href && s.kind !== "Google") ||
                  here.find((s) => s.href) ||
                  here[0];
                if (event?.href)
                  return (
                    <Link
                      key={time}
                      href={event.href}
                      className={
                        event.kind === "Google"
                          ? "time-busy google-block"
                          : "time-busy"
                      }
                      title={event.venue}
                    >
                      {time}
                      <small>
                        <LockKeyhole size={10} />
                        {event.kind === "Google"
                          ? "Google"
                          : event.kind === "Confirmed"
                            ? "Booked"
                            : event.kind === "Programme"
                              ? "Session"
                              : "Reserved"}
                      </small>
                    </Link>
                  );
                if (event)
                  return (
                    <button
                      key={time}
                      className={
                        event.kind === "Blocked" ? "time-busy" : "time-open"
                      }
                      onClick={() => open(times(event).slice(0, 5), event)}
                    >
                      {time}
                      <small>
                        <Pencil size={10} />
                        {event.kind === "Blocked" ? "Blocked" : "Edit"}
                      </small>
                    </button>
                  );
                return (
                  <button
                    key={time}
                    disabled={start <= now}
                    onClick={() => open(time)}
                  >
                    {time}
                    {start > now && <Plus size={12} />}
                  </button>
                );
              })}
            </div>
            <button className="ui-link" onClick={() => open("")}>
              <Plus size={16} />
              Choose another start time
            </button>
          </>
        )}
      </section>
      <dialog
        ref={modal}
        className="stella-modal slot-editor"
        aria-labelledby="slot-heading"
        onClose={() => edit(undefined)}
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        {draft && (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              save(new FormData(e.currentTarget));
            }}
          >
            <div className="month-bar">
              <h2 id="slot-heading" className="font-display text-2xl">
                {old ? "Edit availability" : "Add availability"}
              </h2>
              <button
                type="button"
                aria-label="Close"
                disabled={pending}
                onClick={() => modal.current?.close()}
              >
                <X />
              </button>
            </div>
            <p className="ui-eyebrow">Kampala · East Africa Time</p>
            {old && <input type="hidden" name="edit" value={old.id} />}
            <div className="slot-fields">
              <label>
                Date
                <input
                  type="date"
                  className="ui-input"
                  name="day"
                  min={current}
                  defaultValue={day}
                  required
                />
              </label>
              <label>
                Start time
                <input
                  type="time"
                  name="time"
                  className="ui-input"
                  defaultValue={draft.time}
                  required
                />
              </label>
              <label>
                Duration
                <select
                  name="minutes"
                  className="ui-input"
                  defaultValue={
                    old
                      ? (Date.parse(old.end) - Date.parse(old.start)) / 60000
                      : defaults.minutes
                  }
                >
                  {[15, 30, 45, 60, 90, 120].map((n) => (
                    <option value={n} key={n}>
                      {n} min
                    </option>
                  ))}
                </select>
              </label>
              {old ? (
                <input type="hidden" name="count" value="1" />
              ) : (
                <label>
                  Consecutive slots
                  <input
                    type="number"
                    className="ui-input"
                    name="count"
                    defaultValue="1"
                    min="1"
                    max="12"
                    required
                  />
                </label>
              )}
            </div>
            <label className="block">
              Location or platform
              <input
                name="venue"
                className="ui-input"
                placeholder="Kampala or Google Meet"
                defaultValue={old?.venue ?? defaults.venue}
                maxLength={250}
                required
              />
            </label>
            <label className="block">
              Meeting link (optional)
              <input
                type="url"
                name="url"
                placeholder="https://"
                className="ui-input"
                defaultValue={old?.meeting ?? defaults.url}
                maxLength={1500}
              />
            </label>
            {error && <p role="alert">{error}</p>}
            <button disabled={pending} className="ui-btn w-full">
              {pending ? "Saving…" : old ? "Save changes" : "Publish times"}
            </button>
            {old && (
              <button
                type="button"
                className="ui-link"
                disabled={pending}
                onClick={() => {
                  if (!remove) {
                    ask(true);
                    return;
                  }
                  const f = new FormData();
                  f.set("remove", old.id);
                  save(f);
                }}
              >
                <Trash2 size={15} />
                {remove ? "Confirm removal" : "Remove availability"}
              </button>
            )}
          </form>
        )}
      </dialog>
    </div>
  );
}
