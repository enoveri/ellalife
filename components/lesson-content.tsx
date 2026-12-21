"use client";
import { useActionState, useState } from "react";
import { Block, interactive, kinds } from "@/lib/curriculum";
import { saveResponses } from "@/app/programs/responses";
export function LessonContent({
  blocks,
  answers = {},
  preview = false,
}: {
  blocks: Block[];
  answers?: Record<string, string>;
  preview?: boolean;
}) {
  return (
    <div className="space-y-4 whitespace-pre-wrap break-words">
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
              <p key={b.id} className="text-[15px] leading-7">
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
              <label key={b.id} className="block">
                {b.text}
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
  const [message, action, pending] = useActionState(saveResponses, "");
  const [dirty, set] = useState(false);
  if (!blocks.some((b) => interactive(b.kind)))
    return <LessonContent blocks={blocks} />;
  return (
    <form
      onReset={(e) => e.preventDefault()}
      action={action}
      onChange={() => set(true)}
      onSubmit={() => set(false)}
      className="space-y-3"
    >
      <input type="hidden" name="program" value={program} />
      <input type="hidden" name="lesson" value={lesson} />
      <fieldset disabled={pending}>
        <LessonContent blocks={blocks} answers={answers} />
      </fieldset>
      <p className="text-xs opacity-70">
        Your answers are private. Save before leaving this lesson.
      </p>
      <div className="flex flex-wrap gap-3">
        <button disabled={pending} className="ui-btn">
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
      <p role="status" className="text-sm">
        {pending ? "Saving…" : dirty ? "Unsaved changes" : message}
      </p>
    </form>
  );
}
