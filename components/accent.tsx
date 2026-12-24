/** Shows *starred* words in the rose italic style. Plain text only, never HTML. */
export function Accent({text}: {text: string}) {
  return <>{text.split(/(\*[^*\n]+\*)/g).map((p, i) => p.length > 2 && p.startsWith("*") && p.endsWith("*") ? <em key={i}>{p.slice(1, -1)}</em> : p)}</>;
}
