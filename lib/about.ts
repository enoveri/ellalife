/**
 * Words on the About page, some also on the home page. Ella changes them in Studio > Website > About page.
 * These originals come from her own letters and from how the app works. *Stars* mark the rose italic words.
 */
export const ABOUT = {
  title: "You can always *begin again.*",
  intro: "Ella is a home for personal growth: a place to dream honestly, plan kindly and keep going.",
  belief: "The life you desire deserves your *attention, intention* and *effort.*",
  beliefText: "Whether you are discovering personal development for the first time, trying to become more consistent or simply looking for a fresh start, you have a place here.",
  storyLabel: "A letter from Ella",
  storyTitle: "A new chapter. A\u00a0new\u00a0way of *becoming.*",
  story: `Hello everyone! 🤎

I'm so excited to finally introduce something very close to my heart: **ELLA — Become What You Imagine.**

Ella is a curated lifestyle brand inspired by beautiful living, intentional choices, personal growth, and the little things that make everyday life special.

Through Ella, I will be bringing you thoughtfully handpicked lifestyle products, beautiful home accessories, meaningful gifts, journals, planners, affirmation cards, and other tools designed to inspire you to live intentionally and embrace the woman you're becoming.

But Ella is more than the products. It's about creating a life that reflects your dreams, values, personality, and aspirations.

Think beautiful things with meaning. Thoughtful gifts. Inspiring stationery. Little reminders to dream, grow, and become.

🌿 **Our philosophy: Become What You Imagine.**

I'm looking forward to sharing this journey with you, introducing our collections, and building a community of people who appreciate beautiful things and intentional living.

Thank you for being part of this new chapter.

Welcome to **ELLA**. 🤎

> Beautiful things. Intentional living. Becoming, every day.`,
  whyTitle: "Growth feels lighter when *someone walks with you.*",
  why1Title: "Personal, never copy and paste",
  why1Text: "Ella reads your goal herself, replies privately and builds the next steps with you.",
  why2Title: "Small steps you can keep",
  why2Text: "Short lessons and daily check-ins that fit around work, family and real life.",
  why3Title: "A safe place to be honest",
  why3Text: "Your journal is yours alone. Ella only sees an entry if you choose to share it.",
  why4Title: "Close to home",
  why4Text: "Meet online or in person, and pay in shillings with MTN or Airtel Mobile Money.",
  way1: "Give yourself permission to picture the life you want, before you worry about how.",
  way2: "Put it into words in your private journal. Writing helps you hear yourself think.",
  way3: "Turn it into a target with small next actions you can actually do this week.",
  way4: "Follow a guided program and check in daily, so good intentions become habits.",
  way5: "Keep going, with Ella and the community beside you when it gets hard.",
  questions: `Why do I keep starting over?
What do I really want?
Is it too late to change my path?
How do I stay consistent?
Why do I feel stuck when life looks fine?
How do I make time for me?
Where did my confidence go?
What is my next step?
How do I find my purpose?
How do I say no without guilt?
What would I do if I were not afraid?
How do I let go of the past?
Why am I always so tired?
Am I in the right job?
How do I stop comparing myself?
How do I save when money is tight?
Who am I becoming?
How do I start my own business?
How do I forgive and move on?
How do I balance work and family?
How do I trust myself again?
What makes me truly happy?
How do I finish what I start?
Where do I even begin?`,
};
/** Ella's photo beside the letter, until she uploads another in Studio. */
export const STORY_PHOTO = "/photos/ella.webp";
export type About = typeof ABOUT;
export type AboutKey = keyof About;
export const ABOUT_KEYS = Object.keys(ABOUT) as AboutKey[];

/** The longest text accepted for each box. */
export const aboutLimit = (k: AboutKey) => k === "story" ? 12000 : k === "questions" ? 2200 : /Text$|^intro$|^way/.test(k) ? 400 : 120;

/** Ella's wording where she has written some, the original everywhere else. */
export function mergeAbout(saved: unknown): About {
  const s = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  return Object.fromEntries(ABOUT_KEYS.map(k => [k, typeof s[k] === "string" && s[k] ? s[k] : ABOUT[k]])) as About;
}
export const MAX_QUESTIONS = 24;
export const questionList = (text: string) => [...new Set(text.split("\n").map(x => x.trim().slice(0, 90)).filter(Boolean))].slice(0, MAX_QUESTIONS);
