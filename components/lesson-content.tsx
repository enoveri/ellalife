"use client";
import { useContext, useEffect, useRef, useState, useTransition } from "react";
import { Block, interactive, kinds } from "@/lib/curriculum";
import { saveResponses } from "@/app/programs/responses";
import { Book } from "@/components/lesson-book";
export function LessonContent({
  blocks,
  answers = {},
  preview = false,
}: {
  blocks: Block[];
  answers?: Record<string, string>;
  preview?: boolean;
}) {
  // The first long passage opens with a large letter, as a chapter does.
  const opener = blocks.find((b) => b.kind === "reading");
  const first = opener && opener.text.split("\n")[0].length > 110 && /^\p{L}/u.test(opener.text) ? opener.id : "";
  return (
    <div className="lesson-body space-y-4 whitespace-pre-wrap break-words">
      {blocks.map((b) => {
        const name = "answer-" + b.id;
        switch (b.kind) {
          case "heading":
            return (
              <h4 key={b.id} className="font-display text-2xl">
                {b.text}
              </h4>
            );
          case "reading":
            return (
              <p key={b.id} data-first={b.id === first ? "" : undefined} className="text-[15px] leading-7">
                {b.text}
              </p>
            );
          case "quote":
            return (
              <blockquote
                key={b.id}
                className="rounded-2xl bg-[#fcf0e9] p-5 font-display text-xl italic text-[#90384d]"
              >
                {b.text}
              </blockquote>
            );
          case "reflection":
            return (
              <label key={b.id} className="block font-medium">
                {b.text}
                <textarea
                  className="ui-input mt-2"
                  rows={4}
                  name={name}
                  disabled={preview}
                  maxLength={5000}
                  defaultValue={answers[b.id]}
                  placeholder="Write privately…"
                />
              </label>
            );
          case "task":
            return (
              <label key={b.id} className="flex gap-3">
                <input
                  type="checkbox"
                  name={name}
                  disabled={preview}
                  value="yes"
                  defaultChecked={answers[b.id] === "yes"}
                  className="size-5 shrink-0 accent-[#9d4455]"
                />
                {b.text}
              </label>
            );
          case "rating":
            return (
              <label key={b.id} className="lesson-rate block">
                <span>{b.text}</span>
                <i aria-hidden />
                <select
                  name={name}
                  className="ui-input mt-2"
                  disabled={preview}
                  defaultValue={answers[b.id] || ""}
                >
                  <option value="">Rate from 1 to 10</option>
                  {Array.from({ length: 10 }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </label>
            );
          default:
            return (
              <a
                key={b.id}
                className="ui-link block"
                href={b.url?.startsWith("https://") ? b.url : undefined}
                target="_blank"
                rel="noopener noreferrer"
              >
                {kinds[b.kind]} · {b.text} ↗
              </a>
            );
        }
      })}
    </div>
  );
}
export function Activities({
  blocks,
  answers,
  program,
  lesson,
}: {
  blocks: Block[];
  answers: Record<string, string>;
  program: string;
  lesson: string;
}) {
  const [message, say] = useState("");
  const [bad, fail] = useState(false);
  const [dirty, set] = useState(false);
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const register = useContext(Book);
  // Gives back what went wrong, or nothing. What was typed always stays on the page.
  async function save(data: FormData) {
    set(false);
    const result = await saveResponses(data).catch(() => ({
      ok: false,
      message:
        "Couldn't save. Check your connection and try again: what you typed is still here.",
    }));
    if (!result.ok) set(true);
    fail(!result.ok);
    say(result.message);
    return result.ok ? "" : result.message;
  }
  // Marking the page complete saves its answers first.
  useEffect(() => {
    register?.(lesson, async () =>
      dirty && form.current ? save(new FormData(form.current)) : "",
    );
    return () => register?.(lesson, null);
  });
  if (!blocks.some((b) => interactive(b.kind)))
    return <LessonContent blocks={blocks} />;
  return (
    <form
      ref={form}
      onReset={(e) => e.preventDefault()}
      action={saveResponses as unknown as (data: FormData) => Promise<void>}
      onChange={() => set(true)}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const data = new FormData(
          e.currentTarget,
          (e.nativeEvent as SubmitEvent).submitter,
        );
        start(async () => {
          await save(data);
        });
      }}
    >
      <input type="hidden" name="program" value={program} />
      <input type="hidden" name="lesson" value={lesson} />
      <LessonContent blocks={blocks} answers={answers} />
      <div className="lesson-save space-y-3">
        <p className="text-[13px] text-[#785c58]">
          Your answers are private. They are saved when you press Save answers
          or mark the page complete.
        </p>
        <div className="flex flex-wrap gap-3">
          <button disabled={pending} className="ui-btn-secondary">
            Save answers
          </button>
          <button
            disabled={pending}
            className="ui-link"
            name="journal"
            value="yes"
          >
            Save and add a journal copy
          </button>
        </div>
        <p role={bad ? "alert" : "status"} className="text-sm">
          {pending ? "Saving…" : bad ? message : dirty ? "Unsaved changes" : message}
        </p>
      </div>
    </form>
  );
}
