import { Say } from "./say";
export const kinds = {
  reading: "Reading",
  heading: "Section heading",
  quote: "Affirmation or quote",
  reflection: "Journal prompt",
  task: "Checklist item",
  rating: "Rating · 1–10",
  link: "Resource link",
  video: "Video link",
  audio: "Audio link",
};
export type Kind = keyof typeof kinds;
export type Block = { id: string; kind: Kind; text: string; url?: string };
export const linked = (k: Kind) => ["link", "video", "audio"].includes(k);
export const interactive = (k: Kind) =>
  ["task", "reflection", "rating"].includes(k);
export function parseBlocks(value: string): Block[] {
  if (value.length > 120000)
    throw new Say("Split this lesson into shorter parts.");
  const blocks = JSON.parse(value);
  if (!Array.isArray(blocks) || blocks.length > 60)
    throw new Say("Use up to 60 blocks.");
  const ids = new Set();
  return blocks.map((b) => {
    if (
      !b ||
      typeof b.id !== "string" ||
      !/^[a-z0-9-]{1,64}$/i.test(b.id) ||
      ids.has(b.id) ||
      typeof b.kind !== "string" ||
      !Object.hasOwn(kinds, b.kind) ||
      typeof b.text !== "string" ||
      !b.text.trim() ||
      b.text.length > 12000
    )
      throw new Say("Invalid lesson block");
    ids.add(b.id);
    const result: Block = { id: b.id, kind: b.kind, text: b.text.trim() };
    if (linked(b.kind)) {
      const url = new URL(b.url);
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        url.href.length > 2000
      )
        throw new Say("Use a valid HTTPS link");
      result.url = url.href;
    }
    return result;
  });
}
export function answersFor(blocks: Block[], form: FormData) {
  const answers: Record<string, string> = {};
  for (const b of blocks.filter((x) => interactive(x.kind))) {
    const v = String(form.get("answer-" + b.id) || "").trim();
    if (!v) continue;
    if (
      (b.kind === "rating" && !/^(10|[1-9])$/.test(v)) ||
      (b.kind === "task" && v !== "yes") ||
      v.length > 5000
    )
      throw new Say("Invalid response");
    answers[b.id] = v;
  }
  return answers;
}
