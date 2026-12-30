"use client";
import {useState, useTransition, type FormHTMLAttributes, type ReactNode} from "react";
import {AlertCircle, Check, LoaderCircle} from "lucide-react";

type Action = (data: FormData) => Promise<string | null | void>;

/** A form that keeps what was typed when saving fails and says what to fix. The action returns a message, or null when saved. */
export function SafeForm({action, success, clear = false, busyText = "Saving…", offlineText = "Couldn't save. Check your connection and try again: what you typed is still here.", children, ...rest}: {
  action: Action;
  success?: string;
  clear?: boolean;
  busyText?: string;
  offlineText?: string;
  children: ReactNode;
} & Omit<FormHTMLAttributes<HTMLFormElement>, "action">) {
  const [busy, start] = useTransition();
  const [problem, fail] = useState("");
  const [saved, note] = useState(false);
  return (
    <form
      {...rest}
      // Used only if the page hasn't finished loading its scripts.
      action={action as (data: FormData) => Promise<void>}
      aria-busy={busy}
      onChange={() => { if (problem) fail(""); if (saved) note(false); }}
      onSubmit={e => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget;
        const data = new FormData(form, (e.nativeEvent as SubmitEvent).submitter);
        fail("");
        note(false);
        start(async () => {
          let result: string | null | void;
          try {
            result = await action(data);
          } catch (e) {
            // The app is moving to another page.
            if (String((e as {digest?: string})?.digest || "").startsWith("NEXT_")) throw e;
            result = offlineText;
          }
          if (result) return fail(result);
          if (clear) form.reset();
          if (success) note(true);
        });
      }}
    >
      {children}
      {problem ? (
        <p role="alert" className="safe-note" data-bad=""><AlertCircle size={16} className="shrink-0" />{problem}</p>
      ) : busy ? (
        <p role="status" className="safe-note"><LoaderCircle size={15} className="shrink-0 animate-spin" />{busyText}</p>
      ) : saved ? (
        <p role="status" className="safe-note"><Check size={16} className="shrink-0" />{success}</p>
      ) : null}
    </form>
  );
}
