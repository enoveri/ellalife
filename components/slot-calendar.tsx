"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
export type Slot = {
  id: string;
  start: string;
  end: string;
  venue: string;
  kind?: string;
  href?: string;
  meeting?: string;
  ignored?: boolean;
  canEdit?: boolean;
};
export function dayOf(start: string) {
  return new Date(Date.parse(start) + 10800000).toISOString().slice(0, 10);
}
export function times(s: Slot, local = false) {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: local ? undefined : "Africa/Kampala",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (
    format.format(new Date(s.start)) + " – " + format.format(new Date(s.end))
  );
}
export function SlotCalendar({
  slots,
  day,
  select,
  admin = false,
  today,
}: {
  slots: Slot[];
  day: string;
  select: (d: string) => void;
  admin?: boolean;
  today: string;
}) {
  const [month, setMonth] = useState(day.slice(0, 7));
  const start = new Date(month + "-01T00:00Z");
  const y = start.getUTCFullYear(),
    m = start.getUTCMonth(),
    offset = (start.getUTCDay() + 6) % 7;
  const move = (by: number) =>
    new Date(Date.UTC(y, m + by, 1)).toISOString().slice(0, 7);
  const counts = new Map<string, Set<string>>();
  for (const s of slots) {
    if (s.ignored) continue;
    const first = dayOf(s.start),
      last = dayOf(new Date(Date.parse(s.end) - 1).toISOString());
    const lower = month + "-01",
      upper = move(1) + "-01";
    for (
      let d = first < lower ? lower : first;
      d <= last && d < upper;
      d = new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10)
    ) {
      if (!counts.has(d)) counts.set(d, new Set());
      counts.get(d)!.add(s.kind || "Open");
    }
  }
  return (
    <div className="month-picker">
      <div className="month-bar">
        <button
          type="button"
          aria-label="Previous month"
          disabled={!admin && month <= today.slice(0, 7)}
          onClick={() => setMonth(move(-1))}
        >
          <ChevronLeft />
        </button>
        <strong aria-live="polite">
          {start.toLocaleString("en-GB", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </strong>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setMonth(move(1))}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="month-grid">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={i} />
        ))}
        {Array.from(
          { length: new Date(Date.UTC(y, m + 1, 0)).getUTCDate() },
          (_, i) => {
            const d = month + "-" + String(i + 1).padStart(2, "0"),
              kinds = counts.get(d);
            return (
              <button
                type="button"
                key={d}
                aria-label={d + (kinds ? " " + [...kinds].join(", ") : "")}
                aria-pressed={day === d}
                aria-current={d === today ? "date" : undefined}
                disabled={!admin && !kinds}
                onClick={() => select(d)}
              >
                {i + 1}
                <span>
                  {kinds && [...kinds].map((k) => <i key={k} data-kind={k} />)}
                </span>
              </button>
            );
          },
        )}
      </div>
      <small>
        ● Available{" "}
        {admin && (
          <>
            {" "}
            · <b style={{ color: "#a34554" }}>●</b> Reserved
          </>
        )}{" "}
        · Kampala time (EAT)
      </small>
    </div>
  );
}
