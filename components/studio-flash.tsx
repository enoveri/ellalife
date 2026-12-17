/** The banner Studio forms come back to: "Saved" or what went wrong. */
export function StudioFlash({error, saved}: {error?: string | string[]; saved?: string | string[]}) {
  const e = Array.isArray(error) ? error[0] : error;
  if (e) return <p role="alert" className="rounded-2xl border border-[#9D4455] bg-white p-3 text-sm font-semibold text-[#9D4455]">{e.slice(0, 300)}</p>;
  if (saved) return <p role="status" className="rounded-2xl bg-[#E3EED9] p-3 text-sm font-semibold">Saved.</p>;
  return null;
}
