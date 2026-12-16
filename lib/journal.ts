import "server-only";
import {todayEAT} from "@/lib/checkins";

// Reflection prompts, one suggested per day (rotating). Members can also write freely.
export const PROMPTS = [
  "What is one thing you are proud of from this week, however small?",
  "What drained your energy today, and what gave you energy?",
  "What would make tomorrow a good day?",
  "Which goal matters most to you right now, and why?",
  "What is a belief about yourself you would like to let go of?",
  "Describe a moment today when you felt most like yourself.",
  "What are you avoiding, and what is the smallest step toward it?",
  "Who supported you recently? How could you thank them?",
  "What did you learn from a mistake or setback this week?",
  "If your future self could send you a note today, what would it say?",
  "What does 'enough' look like for you this season?",
  "Where did you keep a promise to yourself this week?",
  "What is taking up space in your mind? Write it all down.",
  "What boundary would protect your peace right now?",
  "List three things you are grateful for and why each matters.",
  "What habit is quietly helping you? Which one is holding you back?",
  "When did you last feel calm? What made it possible?",
  "What would you attempt if you knew you could not fail?",
  "How have you grown compared with a year ago?",
  "What does your ideal ordinary day look like?",
  "What feedback have you received lately, and what is true in it?",
  "What are you ready to say yes to? What should you say no to?",
  "Write about a fear you have, then about what you would do with courage.",
  "What small win can you celebrate today?",
  "Which relationship would you like to invest more in, and how?",
  "What would rest look like for you this week?",
  "What story are you telling yourself about a current challenge? Is there another version?",
  "What are three words you want to describe your next month?",
  "What did today teach you?",
  "What is one kind thing you can do for yourself tomorrow?",
] as const;

/** Today's suggested prompt (changes daily, East Africa Time). */
export function todaysPrompt() {
  const day = Math.floor(Date.parse(todayEAT() + "T00:00:00Z") / 86400_000);
  const index = day % PROMPTS.length;
  return {index, text: PROMPTS[index]};
}

export function promptAt(i: unknown) {
  const n = Number(i);
  return Number.isInteger(n) && n >= 0 && n < PROMPTS.length ? PROMPTS[n] : "";
}

export type Entry = {
  id: string; title: string; body: string; prompt: string; plan_id: string | null; goal: string | null;
  shared_at: string | null; created_at: string; updated_at: string;
};

/** A short label for an entry: its title, or the start of its text. */
export function entryLabel(e: {title: string; body: string}) {
  if (e.title) return e.title;
  const line = e.body.trim().split(/\n/)[0];
  return line.length > 70 ? line.slice(0, 70).trimEnd() + "…" : line;
}
