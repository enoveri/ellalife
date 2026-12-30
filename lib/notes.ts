/** Random looks for the question notes on the home page. Runs on the server; the browser then finds places for them. */
export const SHAPES = ["square", "circle", "heart", "flower", "cloud", "arch", "blob", "bubble", "star", "tag", "leaf", "hexagon", "clover", "drop", "ticket", "sun"] as const;
export type Note = {q: string; shape: typeof SHAPES[number]; tone: number; face: number; size: number; turn: number; beat: number; vary: number};

function shuffle<T>(list: readonly T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** One note per question. Every shape is used once before any comes back. */
export function scatter(questions: string[]): Note[] {
  const shapes = shuffle(SHAPES), tones = shuffle([0, 1, 2, 3, 4, 5]), faces = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
  return shuffle(questions).map((q, i) => ({
    q, shape: shapes[i % SHAPES.length], tone: tones[i % 6], face: faces[i % 8] + 8 * Math.floor(i / 8),
    size: Math.round(138 + Math.min(34, Math.max(0, q.length - 26) * 1.5)),
    turn: (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 9), beat: Math.random(), vary: +(.8 + Math.random() * .34).toFixed(2),
  }));
}
