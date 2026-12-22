"use client";
import { programmeLinks } from "@/lib/course-design";
import { useState } from "react";
import { Share2, Link2, Download, Check } from "lucide-react";
export function ShareProgram({
  id,
  title,
  version,
}: {
  id: string;
  title: string;
  version: string;
}) {
  const [done, set] = useState(false),
    [manual, show] = useState(false);
  const { url } = programmeLinks(id, version);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      set(true);
      setTimeout(() => set(false), 3000);
    } catch {
      show(true);
    }
  }
  return (
    <div className="program-share">
      <button
        type="button"
        onClick={async () => {
          if (!navigator.share) return copy();
          try {
            await navigator.share({
              title,
              text: "Join me on Ella · " + title,
              url,
            });
          } catch (e) {
            if ((e as Error).name !== "AbortError") await copy();
          }
        }}
      >
        <Share2 size={16} /> Share
      </button>
      <button type="button" onClick={copy}>
        {done ? <Check size={16} /> : <Link2 size={16} />}
        {done ? "Copied" : "Copy link"}
      </button>
      <a
        href={"/api/course-art/" + id + "?flyer=1&v=" + version}
        download="Ella-programme.png"
      >
        <Download size={16} /> Flyer
      </a>
      {manual && (
        <input
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
          className="ui-input"
        />
      )}
    </div>
  );
}
