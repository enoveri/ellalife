import Link from "next/link";

/** The photo side of the sign-in and getting-started pages. Only shown on big screens. */
export function AuthPhoto() {
  return (
    <aside className="auth-photo">
      <Link href="/" aria-label="Ella Life home"><img src="/brand/ella-logo-light.svg" alt="Ella Life" width="132" height="68"/></Link>
      <div><p className="font-display">Become what <br/>you <em>imagine.</em></p><p>Guided programs, a private journal and Ella to talk to, all in one quiet place.</p></div>
    </aside>
  );
}
