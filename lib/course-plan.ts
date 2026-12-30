export type Rule = {
  title: string;
  body: string;
  channels: string[];
  hour?: number;
  offset?: number;
};
export type Rules = Record<string, Rule>;
const app = ["inbox", "push"],
  all = [...app, "email"];
function rule(
  title: string,
  body: string,
  channels = all,
  hour?: number,
): Rule {
  return { title, body, channels, hour };
}
export const defaults: Rules = {
  welcome: rule(
    "Welcome to {program}",
    "Hello {name}, your place is confirmed. Start with the first lesson and save your answers as you go.",
  ),
  daily: rule(
    "Day {day} · {lesson}",
    "Hello {name}, today’s lesson is ready.\n\n{affirmation}\n\n{action}",
    all,
    7,
  ),
  incomplete: rule(
    "A little time for {program}",
    "{name}, you can still finish {lesson} today. Take it one step at a time.",
    app,
    18,
  ),
  evening: rule(
    "Evening reflection",
    "{name}, take a quiet moment for today’s question.\n\n{reflection}",
    app,
    20,
  ),
  inactive: rule(
    "Pick up where you left off",
    "Hello {name}, it’s been two days. You can return to {program} without starting over.",
  ),
  milestone: rule(
    "You reached {percent}%",
    "Well done, {name}. You’ve reached another milestone in {program}.",
    app,
  ),
  complete: rule(
    "You completed {program}",
    "Congratulations, {name}! Take a moment to celebrate. What will you carry forward?",
  ),
  next: rule(
    "Your next step",
    "{name}, revisit your commitment and explore the next programme that fits your goals.",
    all,
    9,
  ),
  published: rule(
    "New programme · {program}",
    "Hello {name}, registration is open. Explore the lessons and decide whether to join.",
    ["inbox"],
  ),
  admin: rule(
    "New enrolment · {program}",
    "{name}, a participant has joined your programme.",
    ["inbox"],
  ),
  weekly: rule(
    "Weekly report · {program}",
    "{name}, here’s your weekly update.\n\n{stats}",
    ["inbox", "email"],
    8,
  ),
};
const ms = 86400000;
export const dateKey = (date: number) => Math.floor((date + 10800000) / ms);
export function plan(p: any, person: any, now: number) {
  const rules: Rules = { ...defaults, ...p.alert_rules },
    out: any[] = [];
  const today = dateKey(now),
    hour = Math.floor((now + 10800000 - today * ms) / 3600000);
  const time = (v: any) => new Date(v).valueOf();
  const joined = time(person.joined),
    // Counted by ella.program_day, the same count that opens the pages.
    day = Number(person.day ?? 0),
    joinedToday = dateKey(joined) === today,
    joinedHour = Math.floor((joined + 10800000 - dateKey(joined) * ms) / 3600000);
  const lessons: any[] = p.lessons,
    done: string[] = person.done || [],
    count = lessons.filter((l) => done.includes(l.id)).length;
  const finished = lessons.length > 0 && count === lessons.length;
  const open = lessons.find(
    (l) => !done.includes(l.id) && (p.self_paced || l.day === day),
  );
  const blocks: any[] = open?.blocks || [];
  const after = (label: string) => {
    const i = blocks.findIndex(
      (b) => b.kind === "heading" && b.text.toLowerCase().includes(label),
    );
    return i < 0 ? "" : blocks[i + 1]?.text;
  };
  const percent = Math.floor((count * 100) / Math.max(lessons.length, 1));
  const vars: Record<string, string> = {
    program: p.title,
    name: person.name?.trim().split(/\s+/)[0] || "there",
    day: String(day),
    lesson: open?.title || "",
    affirmation: blocks.find((b) => b.kind === "quote")?.text || "",
    action:
      after("action") || blocks.find((b) => b.kind === "task")?.text || "",
    reflection: after("evening") || "What did you learn today?",
    percent: String(percent),
    stats: p.stats || "",
  };
  const path = "/programs/" + p.id;
  function emit(kind: string, key = kind, url = path) {
    const r = rules[kind];
    if (!r || hour < (r.hour ?? 0)) return;
    const format = (s: string) =>
      s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
    for (const channel of r.channels)
      if (person[channel] !== false)
        out.push({
          uid: person.uid,
          k: key,
          ch: channel,
          title: format(r.title).slice(0, 150),
          body: format(r.body),
          path: url,
        });
  }
  if (person.subscribed) {
    const age = today - dateKey(time(person.subscribed));
    for (const [key, r] of Object.entries(rules))
      if (key.startsWith("letter") && age === r.offset)
        emit(
          key,
          key + "-" + time(person.subscribed),
          key === "letter1" && p.blueprint
            ? "/api/program-resource/" + p.blueprint
            : path,
        );
  }
  if (
    p.announced_at &&
    now - time(p.announced_at) < ms &&
    !person.joined &&
    !person.admin
  )
    emit("published");
  if (person.admin) {
    for (const member of p.recent)
      emit("admin", "admin-" + member, "/studio" + path);
    if ((today + 4) % 7 === 1 && p.total > 0)
      emit("weekly", "weekly-" + today, "/studio" + path);
  }
  if (!person.joined) return out;
  if (joinedToday) emit("welcome");
  if (finished) {
    const age = today - dateKey(time(person.completed));
    if (age === 0 && now - time(person.completed) < ms) emit("complete");
    if (age === 1) emit("next", "next", p.recommendation ? "/programs/"+p.recommendation : "/programs");
    return out;
  }
  if (
    percent >= 25 &&
    today === dateKey(time(person.completed)) &&
    now - time(person.completed) < ms
  ) {
    const mark = Math.floor(percent / 25) * 25;
    vars.percent = String(mark);
    emit("milestone", "milestone-" + mark);
  }
  if (day >= 1 && open) {
    const own = rules["day" + day] && !p.self_paced,
      daily = own ? "day" + day : "daily";
    // On the day of joining, skip a reminder whose hour had already passed. A message written for Day 1 is always sent.
    const due = (kind: string) =>
      !joinedToday || joinedHour < (rules[kind]?.hour ?? 0);
    if (own || due(daily)) emit(daily, "daily-" + today);
    if (
      due("incomplete") &&
      (hour < rules.evening.hour! || !rules.evening.channels.length)
    )
      emit("incomplete", "incomplete-" + today);
    if (!person.savedToday && due("evening")) emit("evening", "evening-" + today);
  }
  const last = Math.max(
    joined,
    time(person.completed || 0),
    time(person.saved || 0),
  );
  if (now - last >= 2 * ms && now - last < 3 * ms)
    emit("inactive", "inactive-" + last);
  return out;
}
