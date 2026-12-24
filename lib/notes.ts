/** Random looks and places for the question notes on the home page. Runs on the server, once per visit. */
export const SHAPES = ["square", "circle", "heart", "flower", "cloud", "arch", "blob", "bubble"] as const;
export type Note = {q: string; shape: typeof SHAPES[number]; tone: number; face: number; size: number; x: number; y: number; turn: number; beat: number; markX: number; markSize: number};

function shuffle<T>(list: readonly T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** One note per question, each with a different shape. They alternate loosely between the two sides so they never line up. */
export function scatter(questions: string[]): Note[] {
  const shapes = shuffle(SHAPES), tones = shuffle([0, 1, 2, 3, 4, 5]), faces = shuffle([0, 1, 2, 3, 4, 5, 6, 7]), flip = Math.random() < .5 ? 0 : 1;
  // The second and third notes sit on the rose band, where rose paper (5) would not show.
  const rose = tones.indexOf(5);
  if (rose === 1 || rose === 2) [tones[rose], tones[rose + 2]] = [tones[rose + 2], tones[rose]];
  return shuffle(questions).map((q, i) => {
    const left = (i + flip) % 2 === 0;
    return {
      q, shape: shapes[i % 8], tone: tones[i % 6], face: faces[i % 8],
      size: Math.round(158 + Math.min(40, Math.max(0, q.length - 26) * 1.7)),
      x: left ? Math.random() * .4 : .6 + Math.random() * .4, y: Math.random(),
      turn: (Math.random() < .5 ? -1 : 1) * (3 + Math.random() * 8), beat: Math.random(),
      markX: left ? .62 + Math.random() * .3 : .04 + Math.random() * .3, markSize: Math.round(70 + Math.random() * 70),
    };
  });
}
/** Chooses which of the gaps between sections get a note: spread down the page, but different each time. */
export function pickGaps(notes: Note[], gaps: number): (Note | undefined)[] {
  const out: (Note | undefined)[] = Array(gaps).fill(undefined), k = Math.min(notes.length, gaps);
  for (let i = 0; i < k; i++) {
    const from = Math.floor(i * gaps / k), to = Math.floor((i + 1) * gaps / k);
    out[from + Math.floor(Math.random() * (to - from))] = notes[i];
  }
  return out;
}
