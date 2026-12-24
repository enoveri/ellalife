"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  MessageCircle,
  CalendarDays,
  NotebookPen,
  ListChecks,
  Settings2,
  Check,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
const Scope = createContext("");
const tabs = ["Conversation", "Plan", "Sessions", "Report", "Details"];
const icons = [MessageCircle, ListChecks, CalendarDays, NotebookPen, Settings2];
export function ConsultationDesk({
  scope,
  children,
  initial = 0,
}: {
  scope: string;
  children: ReactNode[];
  initial?: number;
}) {
  const [tab, select] = useState(initial),
    [toast, show] = useState("");
  useEffect(() => {
    const sync = () => {
      const i = tabs.findIndex((t) => "#" + t.toLowerCase() === location.hash);
      select(i < 0 ? initial : i);
    };
    sync();
    // A link above the tabs opens a tab that may be below the screen.
    const jump = () => {
      sync();
      // Wait for the new tab, which can make the page longer.
      setTimeout(() => document.querySelector(".cs-tabs")?.scrollIntoView({ block: "start" }), 60);
    };
    window.addEventListener("hashchange", jump);
    const saved = (e: Event) => show((e as CustomEvent).detail);
    window.addEventListener("ella-saved", saved);
    return () => {
      window.removeEventListener("hashchange", jump);
      window.removeEventListener("ella-saved", saved);
    };
  }, [initial]);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => show(""), 4200);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    const log = document.querySelector(".cs-messages");
    if (tab === 0 && log) log.scrollTop = log.scrollHeight;
  }, [children, tab]);
  return (
    <Scope.Provider value={scope}>
      <nav aria-label="Consultation sections" className="cs-tabs">
        {tabs.map((t, i) => {
          const Icon = icons[i];
          return (
            <button
              key={t}
              aria-pressed={tab === i}
              onClick={() => {
                select(i);
                history.replaceState(history.state, "", "#" + t.toLowerCase());
              }}
            >
              <Icon size={19} />
              {i === 0 ? "Chat" : t}
            </button>
          );
        })}
      </nav>
      {children.map((panel, i) => (
        <div key={i} hidden={tab !== i} className="cs-panel">
          {panel}
        </div>
      ))}
      {toast && (
        <div role="status" className="cs-toast">
          <Check size={17} />
          {toast}
        </div>
      )}
    </Scope.Provider>
  );
}
type Save = (data: FormData) => Promise<string | null>;
export function SaveForm({
  action,
  children,
  className,
  draft,
  success,
  clear = false,
}: {
  action: Save;
  children: ReactNode;
  className?: string;
  draft?: string;
  success: string;
  clear?: boolean;
}) {
  const key = "ella:case:" + useContext(Scope) + ":" + draft,
    ref = useRef<HTMLFormElement>(null),
    router = useRouter();
  const [busy, setBusy] = useState(false),
    [error, fail] = useState(""),
    [hint, note] = useState("");
  useEffect(() => {
    if (!draft || !ref.current) return;
    try {
      const stored = sessionStorage.getItem(key);
      if (!stored) return;
      const { at, values } = JSON.parse(stored);
      if (Date.now() - at > 86400000) {
        sessionStorage.removeItem(key);
        return;
      }
      for (const [name, value] of Object.entries(values)) {
        const el = ref.current.elements.namedItem(name);
        if (
          el instanceof HTMLTextAreaElement ||
          el instanceof HTMLSelectElement ||
          (el instanceof HTMLInputElement && el.type !== "hidden")
        )
          el.value = String(value);
      }
      note("Draft restored in this tab");
    } catch {}
  }, [key, draft]);
  function remember() {
    fail("");
    note("");
    if (!draft || !ref.current) return;
    const data = new FormData(ref.current);
    data.delete("consultation");
    try {
      sessionStorage.setItem(
        key,
        JSON.stringify({ at: Date.now(), values: Object.fromEntries(data) }),
      );
      note("Draft saved in this tab");
    } catch {
      note("Draft only on this page");
    }
  }
  return (
    <form
      ref={ref}
      onChange={remember}
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const form = e.currentTarget,
          button = (e.nativeEvent as SubmitEvent).submitter;
        const data = new FormData(form);
        if (button instanceof HTMLButtonElement && button.name)
          data.set(button.name, button.value);
        if (
          data.get("url") &&
          !String(data.get("url")).startsWith("https://")
        ) {
          fail("Use a link starting with https://");
          return;
        }
        setBusy(true);
        fail("");
        try {
          const problem = await action(data);
          if (problem !== null) {
            fail(problem || "Save not confirmed. Check the current details.");
            return;
          }
          if (draft)
            try {
              sessionStorage.removeItem(key);
            } catch {}
          if (clear) form.reset();
          note(success);
          window.dispatchEvent(
            new CustomEvent("ella-saved", { detail: success }),
          );
          router.refresh();
        } catch {
          fail(
            "Couldn’t confirm the save. Check your connection and reload before retrying.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset className={className} disabled={busy}>
        {children}
      </fieldset>
      {error ? (
        <p role="alert" className="cs-error">
          <AlertCircle size={16} />
          {error}
        </p>
      ) : (
        <small className="cs-hint" role="status">
          {busy ? (
            <>
              <LoaderCircle className="animate-spin" size={14} />
              Saving…
            </>
          ) : (
            hint
          )}
        </small>
      )}
    </form>
  );
}
