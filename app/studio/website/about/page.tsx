import Link from "next/link";
import {CheckCircle2, ExternalLink} from "lucide-react";
import {requireAdmin} from "@/lib/auth/admin";
import {db} from "@/lib/programs";
import {ABOUT, aboutLimit, mergeAbout, MAX_QUESTIONS, STORY_PHOTO, type AboutKey} from "@/lib/about";
import {ImageField} from "@/components/image-field";
import {saveAbout} from "../actions";
export const dynamic = "force-dynamic";

export default async function AboutEditor({searchParams}: {searchParams: Promise<{saved?: string; error?: string}>}) {
  await requireAdmin();
  const q = await searchParams;
  const [row] = await db()`select about, story_data is not null as has_photo, extract(epoch from updated_at)::bigint as v from ella.site_profile where id`;
  const a = mergeAbout(row?.about);
  const box = (k: AboutKey, label: string, rows = 1, hint?: string) => (
    <label className="block text-[13px] font-semibold text-[#785c58]">{label}
      {hint && <span className="mt-0.5 block font-normal">{hint}</span>}
      {rows > 1
        ? <textarea name={k} defaultValue={a[k]} rows={rows} maxLength={aboutLimit(k)} placeholder={ABOUT[k]} className="ui-input mt-1.5" />
        : <input name={k} defaultValue={a[k]} maxLength={aboutLimit(k)} placeholder={ABOUT[k]} className="ui-input mt-1.5" />}
    </label>
  );
  const save = <button className="ui-btn w-full">Save About page</button>;
  return (
    <section className="mx-auto max-w-3xl space-y-5 px-4 py-6 md:px-8">
      <Link href="/studio/website" className="ui-link">‹ Website</Link>
      <header className="space-y-1.5">
        <p className="ui-eyebrow">Your website</p>
        <h1 className="font-display text-[34px] leading-[1.05]">About page</h1>
        <p className="text-[15px] text-[#785c58]">Tell people who you are and why Ella exists. Put *stars* around words you want in rose italics. Empty a box and save to bring back the original wording.</p>
        <Link href="/about" target="_blank" className="ui-link pt-1">View the About page <ExternalLink size={14} /></Link>
      </header>
      {q.saved && <p role="status" className="ui-card-tint flex items-center gap-2 p-3 text-[14px] font-medium text-[#833646]"><CheckCircle2 size={18} /> Saved. The website is updated.</p>}
      {q.error && <p role="alert" className="ui-card-tint p-3 text-[14px] text-[#833646]">Your words are saved, but that photo couldn't be used. Try a JPEG or PNG.</p>}
      <form action={saveAbout} className="space-y-5">
        <div className="ui-card space-y-4 p-4">
          <div><h2 className="font-display text-[22px]">Your letter and photo</h2>
            <p className="mt-1 text-[13.5px] text-[#785c58]">Write it the way you would tell a friend. These may help you start:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[13.5px] text-[#785c58]"><li>What was happening in your life before Ella?</li><li>What changed, and what did you learn?</li><li>Why did you start Ella, and who is it for?</li><li>What do you hope people feel when they join?</li></ul></div>
          <ImageField name="story_photo" current={row?.has_photo ? "/api/site/story-photo?v=" + row.v : STORY_PHOTO} max={1100} label="Add a story photo" removeName={row?.has_photo ? "remove_story_photo" : undefined} />
          {box("storyLabel", "Small line above the title")}{box("storyTitle", "Title")}
          {box("story", "Your letter", 18, "Leave an empty line between paragraphs. Put **two stars** around words to make them bold. Start a line with > to make it a quote, or ## for a small heading.")}
          {save}
        </div>
        <div className="ui-card space-y-4 p-4">
          <h2 className="font-display text-[22px]">Top of the page</h2>
          {box("title", "Main heading")}{box("intro", "Introduction", 3)}
        </div>
        <div className="ui-card space-y-4 p-4">
          <div><h2 className="font-display text-[22px]">What you believe</h2><p className="mt-1 text-[13.5px] text-[#785c58]">Also on the home page.</p></div>
          {box("belief", "Your belief", 2)}{box("beliefText", "A few words under it, on the home page", 3)}
        </div>
        <div className="ui-card space-y-4 p-4">
          <div><h2 className="font-display text-[22px]">Why choose Ella</h2><p className="mt-1 text-[13.5px] text-[#785c58]">Also on the home page.</p></div>
          {box("whyTitle", "Heading")}
          {([1, 2, 3, 4] as const).map(n => <div key={n} className="space-y-3 border-t border-[rgba(69,44,41,.085)] pt-4">{box(`why${n}Title`, `Reason ${n}`)}{box(`why${n}Text`, "In a sentence", 2)}</div>)}
        </div>
        <div className="ui-card space-y-4 p-4">
          <div><h2 className="font-display text-[22px]">Question notes</h2><p className="mt-1 text-[13.5px] text-[#785c58]">The paper notes scattered down the home page. Their shapes and places change on every visit.</p></div>
          {box("questions", "Questions", 16, `One on each line, up to ${MAX_QUESTIONS}. Keep each one short, 90 letters at most. Computers show the most; phones show about 11, picked at random.`)}
        </div>
        <div className="ui-card space-y-4 p-4">
          <h2 className="font-display text-[22px]">The Ella way</h2>
          {box("way1", "Dream it", 2)}{box("way2", "Write it", 2)}{box("way3", "Plan it", 2)}{box("way4", "Become it", 2)}{box("way5", "Live it", 2)}
        </div>
        {save}
      </form>
      <p className="text-[13.5px] text-[#785c58]">Your name, photo and short bio are in <Link href="/studio/website#coach" className="ui-link">Meet Ella</Link>.</p>
    </section>
  );
}
