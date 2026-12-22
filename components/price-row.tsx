"use client";
import { useActionState, useState } from "react";
import { ugx } from "@/lib/course-design";
import Link from "next/link";
export function PriceRow({
  id,
  version,
  amount,
  title,
  cover,
  published,
  save,
}: {
  id: string;
  version: string;
  amount: number;
  title: string;
  cover: string;
  published: boolean;
  save: (previous: string, f: FormData) => Promise<string>;
}) {
  const [message, action, pending] = useActionState(save, "");
  const [paid, setPaid] = useState(amount > 0),
    [value, setValue] = useState(amount ? String(amount) : "");
  const dirty = paid !== !!amount || (paid && Number(value) !== amount);
  return (
    <form className="ui-card price-row" action={action}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="version" value={version} />
      <Link
        className="flex items-center gap-3 min-w-0"
        href={id==="consultation"?"/studio/calendar":"/studio/programs/" + id}
      >
        <img className="mini-cover" alt="" src={cover} />
        <span className="break-words">
          <strong>{title}</strong>
          <small className="block">
            {id==="consultation"?"Per consultation":published ? "Published" : "Draft"} · {ugx(amount)}
          </small>
        </span>
      </Link>
      <label>
        Access
        <select
          name="mode"
          className="ui-input"
          value={paid ? "paid" : "free"}
          onChange={(e) => setPaid(e.target.value === "paid")}
        >
          <option value="free">Free</option>
          <option value="paid">Paid</option>
        </select>
      </label>
      <label>
        Fee (UGX)
        <input
          className="ui-input"
          name="amount"
          type="number"
          min="1"
          max="100000000"
          required
          disabled={!paid}
          value={paid ? value : "0"}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <div>
        <button
          disabled={pending || !dirty}
          className="ui-btn disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save price"}
        </button>
        <small role="status" className="block">
          {dirty && message === "Saved" ? "" : message}
        </small>
      </div>
    </form>
  );
}
