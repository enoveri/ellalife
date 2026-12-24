import Image from "next/image";

/** Photo header for the public pages: words over the photo on phones, side by side on wider screens. */
export function PageHero({photo, focus = "50% 50%", eyebrow, title, text, children}: {photo: string; focus?: string; eyebrow: string; title: React.ReactNode; text?: string; children?: React.ReactNode}) {
  return (
    <header className="photo-hero">
      <div className="photo-hero-media"><Image src={`/photos/${photo}.webp`} alt="" fill priority unoptimized style={{objectPosition: focus}} /></div>
      <div className="photo-hero-copy">
        <p className="ui-eyebrow">{eyebrow}</p>
        <h1 className="font-display">{title}</h1>
        {text && <p className="photo-hero-text">{text}</p>}
        {children && <div className="flex flex-wrap gap-2 pt-1">{children}</div>}
      </div>
    </header>
  );
}
