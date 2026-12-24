// Change this date whenever the terms or privacy page changes in a way members should agree to again.
export const TERMS_VERSION = "2026-12-24";
export const TERMS_DATE = "24 December 2026";
export const CONTACT = "hello@ellalife.org";
const KEY = "ella-terms";

/** Remembers the tick made on the "Create account" form until the profile is saved, even through Google. */
export function rememberAgreement(yes: boolean) {
  try { if (yes) sessionStorage.setItem(KEY, TERMS_VERSION); else sessionStorage.removeItem(KEY); } catch {}
}
export function agreedEarlier() {
  try { return sessionStorage.getItem(KEY) === TERMS_VERSION; } catch { return false; }
}
