import {saveEntry} from "@/app/customer/journal/actions";
import {SafeForm} from "@/components/safe-form";
import {cbox, cin, primary} from "@/lib/consultations";
import {LockKeyhole, Share2} from "lucide-react";

/** Form to write or edit a journal entry. */
export function JournalEditor({entry, prompt, promptIndex, goals}: {
  entry?: {id: string; title: string; body: string; plan_id: string | null; shared_at: string | null};
  prompt?: string;
  promptIndex?: number;
  goals: {id: string; title: string}[];
}) {
  return (
    <SafeForm action={saveEntry} className={cbox}>
      {entry && <input type="hidden" name="id" value={entry.id} />}
      {!entry && promptIndex !== undefined && <input type="hidden" name="prompt" value={promptIndex} />}
      {prompt && <p className="rounded-xl bg-[#FFF2EC] p-3 font-display text-xl leading-snug">{prompt}</p>}
      <label className="block space-y-1 text-sm">
        <span className="font-semibold">Title <span className="font-normal text-[#785c58]">(optional)</span></span>
        <input name="title" maxLength={150} className={cin} defaultValue={entry?.title || ""} />
      </label>
      <label className="block space-y-1 text-sm">
        <span className="font-semibold">Your reflection</span>
        <textarea name="body" required maxLength={20000} rows={12} className={cin + " leading-relaxed"} defaultValue={entry?.body || ""}
          placeholder="Write as much or as little as you like." />
      </label>
      {goals.length > 0 && (
        <label className="block space-y-1 text-sm">
          <span className="font-semibold">Related goal <span className="font-normal text-[#785c58]">(optional)</span></span>
          <select name="goal" className={cin} defaultValue={entry?.plan_id || ""}>
            <option value="">None</option>
            {goals.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </label>
      )}
      <label className="flex items-start gap-3 rounded-xl border border-[#E8BAB9] bg-white p-3 text-sm">
        <input type="checkbox" name="share" defaultChecked={!!entry?.shared_at} className="mt-1 size-4 accent-[#9D4455]" />
        <span>
          <strong className="flex items-center gap-1"><Share2 size={15} /> Share this entry with Ella</strong>
          <span className="block text-[#785c58]">Leave unticked to keep it private. You can change this at any time.</span>
        </span>
      </label>
      <button className={primary + " w-full"}>Save entry</button>
      <p className="flex items-center gap-1 text-xs text-[#785c58]"><LockKeyhole size={13} /> Entries are private unless you choose to share them.</p>
    </SafeForm>
  );
}
