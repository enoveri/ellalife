// Turns a question from the home page's floating notes into a ready-to-send guidance request.
/** Opens for everyone, signed in or not. */
export const askHref = (question: string) => "/ask?q=" + encodeURIComponent(question);
/** The same request on the member's own form, where it can be sent. */
export const askMember = (question: string) => "/customer/consultations/new?ask=" + encodeURIComponent(question);

const areas: [RegExp, string][] = [
  [/relationship|marriage|married|love|friend|family|partner|husband|wife|parent/i, "Relationships"],
  [/career|\bjobs?\b|business|\bwork\b|money|income/i, "Career & business"],
  [/health|sleep|tired|stress|anxi|weight|\bbody\b|\brest\b/i, "Wellness"],
  [/start(ing)? over|consisten|habit|disciplin|procrastinat|giv(e|ing) up|finish/i, "Discipline & habits"],
  [/\btime\b|\bplan|organi[sz]|\bbusy\b|balance/i, "Organization & planning"],
];

/** First answers for the form. The member can change every one of them before sending. */
export function askDefaults(question: string) {
  return {
    category: areas.find(([words]) => words.test(question))?.[1] || "Personal growth",
    context: "I keep asking myself: “" + question + "”",
    support: "Help me find a clear answer and a simple plan I can follow.",
  };
}
