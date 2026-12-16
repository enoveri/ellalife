import {addDays, shortDay, mood as moodOf, energyLabel, type Checkin} from "@/lib/checkins";

const BAR = "#9D4455";   // brand hue, one series per chart
const TRACK = "#F1DCD6"; // recessive baseline / missed-day marker
const INK = "#785c58";   // secondary text

const STEP = 12, W = 8, H = 56, TOP = 4;

/** Top-rounded (4px) column, square at the baseline. */
function column(x: number, h: number) {
  const r = Math.min(4, h / 2), y = TOP + H - h;
  return `M${x},${TOP + H}V${y + r}Q${x},${y} ${x + r},${y}H${x + W - r}Q${x + W},${y} ${x + W},${y + r}V${TOP + H}Z`;
}

function Strip({title, days, rows, pick, describe}: {
  title: string; days: string[]; rows: Map<string, Checkin>;
  pick: (c: Checkin) => number | null; describe: (c: Checkin | undefined, v: number | null) => string;
}) {
  const width = days.length * STEP;
  const values = days.map(d => { const c = rows.get(d); return c ? pick(c) : null; });
  const known = values.filter((v): v is number => v !== null);
  const avg = known.length ? (known.reduce((a, b) => a + b, 0) / known.length).toFixed(1) : null;
  return (
    <figure className="min-w-0 space-y-1">
      <figcaption className="flex items-baseline justify-between gap-2 text-sm">
        <strong>{title}</strong>
        <span className="text-xs" style={{color: INK}}>{avg ? "Average " + avg + " / 5" : "No entries yet"}</span>
      </figcaption>
      <svg viewBox={`0 0 ${width} ${TOP + H + 2}`} className="block h-auto w-full" role="img"
        aria-label={`${title}, last ${days.length} days: ${known.length} entries${avg ? ", average " + avg + " out of 5" : ""}.`}>
        <line x1={0} x2={width} y1={TOP + H + 1} y2={TOP + H + 1} stroke={TRACK} strokeWidth={2} />
        {days.map((d, i) => {
          const v = values[i], x = i * STEP + (STEP - W) / 2;
          return (
            <g key={d}>
              <title>{`${shortDay(d)}: ${describe(rows.get(d), v)}`}</title>
              {/* Hit target: the whole column, wider and taller than the mark. */}
              <rect x={i * STEP} y={0} width={STEP} height={TOP + H + 2} fill="transparent" />
              {v !== null ? <path d={column(x, (v / 5) * H)} fill={BAR} /> : null}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

/** Mood and energy over the last `days` days, as two small daily column charts on the same 1–5 scale. */
export function CheckinChart({checkins, end, days = 30}: {checkins: Checkin[]; end: string; days?: number}) {
  const list = Array.from({length: days}, (_, i) => addDays(end, i - days + 1));
  const rows = new Map(checkins.map(c => [c.day, c]));
  return (
    <div className="space-y-3">
      <Strip title="Mood" days={list} rows={rows} pick={c => c.mood}
        describe={(c, v) => (!c ? "no check-in" : v === null ? "checked in, mood not recorded" : `${moodOf(v)?.label} (${v}/5)`)} />
      <Strip title="Energy" days={list} rows={rows} pick={c => c.energy}
        describe={(c, v) => (!c ? "no check-in" : v === null ? "checked in, energy not recorded" : `${energyLabel(v)} (${v}/5)`)} />
      <p className="flex justify-between text-xs" style={{color: INK}}><span>{shortDay(list[0])}</span><span>Today</span></p>
    </div>
  );
}
