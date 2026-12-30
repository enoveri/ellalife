"use client";
import { useState } from "react";
import { Block, Kind, linked, kinds } from "@/lib/curriculum";
import { saveLesson } from "@/app/studio/programs/curriculum";
import { SafeForm } from "./safe-form";
import { LessonContent } from "./lesson-content";

export function Pace({
  self = false,
  days = 7,
}: {
  self?: boolean;
  days?: number;
}) {
  const [free, set] = useState(self);
  return (
    <div className="space-y-2">
      <label className="block text-sm">
        Learning pace
        <select
          className="ui-input"
          name="pace"
          value={free ? "self" : "guided"}
          onChange={(e) => set(e.target.value === "self")}
        >
          <option value="guided">Day-by-day guide</option>
          <option value="self">Self-paced</option>
        </select>
      </label>
      <label hidden={free} className="text-sm">
        Duration in days
        <input
          name="days"
          type="number"
          min={1}
          max={365}
          defaultValue={days}
          disabled={free}
          required
          className="ui-input"
        />
      </label>
      <p className="text-xs opacity-70">
        {free
          ? "Learners follow the lesson order at their own pace."
          : "Learners see one day at a time. Day 1 opens when they join, Day 2 opens the next day, and so on, each at midnight. You always see every day."}
      </p>
    </div>
  );
}
type Lesson = {
  id: string;
  title: string;
  body: string;
  day: number;
  position: number;
  module_id: string | null;
  blocks: Block[];
};
export function Builder({
  program,
  modules,
  lesson,
  position,
}: {
  program: { id: string; self_paced: boolean; duration_days: number };
  modules: { id: string; title: string }[];
  lesson?: Lesson;
  position: number;
}) {
  const [blocks, set] = useState<Block[]>(lesson?.blocks || []);
  const [body, write] = useState(lesson?.body || "");
  const [kind, choose] = useState<Kind>("reading");
  function move(i: number, j: number) {
    const next = [...blocks];
    next.splice(j, 0, ...next.splice(i, 1));
    set(next);
  }
  function change(i: number, values: Partial<Block>) {
    set(blocks.map((b, index) => (index === i ? { ...b, ...values } : b)));
  }
  return (
    <SafeForm
      action={saveLesson}
      success="Lesson saved"
      className="mt-4 space-y-4"
    >
      <input type="hidden" name="program" value={program.id} />
      <input type="hidden" name="lesson" value={lesson?.id || ""} />
      <label className="block text-sm">
        Lesson title
        <input
          name="title"
          maxLength={150}
          required
          className="ui-input"
          defaultValue={lesson?.title}
        />
      </label>
      <label className="block text-sm">
        Module
        <select
          name="module"
          className="ui-input"
          defaultValue={lesson?.module_id || ""}
        >
          <option value="">Standalone lessons</option>
          {modules.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-2">
        {!program.self_paced && (
          <label className="text-sm">
            Day
            <input
              className="ui-input"
              name="day"
              type="number"
              min={1}
              max={program.duration_days}
              defaultValue={
                lesson?.day || Math.min(position, program.duration_days)
              }
              required
            />
          </label>
        )}
        <label className="text-sm">
          Order
          <input
            className="ui-input"
            name="position"
            type="number"
            min={1}
            max={99999}
            defaultValue={lesson?.position || position}
            required
          />
        </label>
      </div>
      <label className="block text-sm">
        Introduction
        <textarea
          className="ui-input"
          rows={4}
          name="body"
          value={body}
          onChange={(e) => write(e.target.value)}
          maxLength={30000}
          required={!blocks.length}
        />
      </label>
      <input type="hidden" name="blocks" value={JSON.stringify(blocks)} />
      {blocks.map((b, i) => (
        <div key={b.id} className="space-y-2 rounded-2xl bg-[#fcf4ef] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <strong>
              {i + 1} · {kinds[b.kind]}
            </strong>
            <div className="flex gap-3 text-[#90384d]">
              <button
                type="button"
                disabled={!i}
                className="disabled:opacity-30"
                onClick={() => move(i, i - 1)}
              >
                Up
              </button>
              <button
                type="button"
                disabled={i === blocks.length - 1}
                className="disabled:opacity-30"
                onClick={() => move(i, i + 1)}
              >
                Down
              </button>
              <button
                type="button"
                onClick={() => set(blocks.filter((x) => x.id !== b.id))}
              >
                Remove
              </button>
            </div>
          </div>
          <textarea
            aria-label={kinds[b.kind]}
            className="ui-input"
            rows={b.kind === "reading" ? 5 : 2}
            maxLength={12000}
            required
            value={b.text}
            onChange={(e) => change(i, { text: e.target.value })}
          />
          {linked(b.kind) && (
            <input
              type="url"
              aria-label="Link address"
              placeholder="https://"
              className="ui-input"
              pattern="https://.+"
              maxLength={2000}
              required
              value={b.url || ""}
              onChange={(e) => change(i, { url: e.target.value })}
            />
          )}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <select
          className="ui-input min-w-0 flex-1"
          aria-label="Content type"
          value={kind}
          onChange={(e) => choose(e.target.value as Kind)}
        >
          {Object.entries(kinds).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="ui-link"
          disabled={blocks.length >= 60}
          onClick={() =>
            set([...blocks, { kind, id: crypto.randomUUID(), text: "" }])
          }
        >
          + Add block
        </button>
      </div>
      <details className="rounded-xl border p-3">
        <summary className="cursor-pointer font-semibold">
          Preview lesson content
        </summary>
        <p className="my-3 whitespace-pre-wrap">{body}</p>
        <LessonContent blocks={blocks} preview />
      </details>
      <button className="ui-btn">
        {lesson ? "Save lesson" : "Add lesson"}
      </button>
    </SafeForm>
  );
}
