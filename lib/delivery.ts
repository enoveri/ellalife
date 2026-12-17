// Where a shop order goes. Stored in ella.orders.delivery (jsonb).
// `town` and `address` keep the names older orders used.

export type Delivery = {
  name: string;
  phone: string;
  email: string;
  town: string; // district or town
  area: string; // area, village or estate
  address: string; // street, building and landmark
  notes: string; // directions for the rider
  lat: number | null;
  lng: number | null;
  method?: string; // older orders: "Delivery" or "Pickup"
};

export const PHONE_RE = /^\+?[0-9][0-9 ()-]{7,19}$/;

const clip = (v: unknown, n: number) => String(v ?? "").trim().replace(/[ \t]+/g, " ").slice(0, n);
const coord = (v: unknown, max: number) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && Math.abs(n) <= max ? Math.round(n * 1e6) / 1e6 : null;
};

/** Cleans delivery details. Returns an error message when something required is missing. */
export function readDelivery(input: Partial<Record<keyof Delivery, unknown>> | null | undefined): {delivery?: Delivery; error?: string} {
  const x = input || {};
  const d: Delivery = {
    name: clip(x.name, 120), phone: clip(x.phone, 30), email: clip(x.email, 200),
    town: clip(x.town, 120), area: clip(x.area, 120), address: clip(x.address, 300), notes: clip(x.notes, 500),
    lat: coord(x.lat, 90), lng: coord(x.lng, 180),
  };
  if (d.lat === null || d.lng === null) { d.lat = null; d.lng = null; }
  if (!d.name) return {error: "Add the name of the person receiving the order."};
  if (!PHONE_RE.test(d.phone)) return {error: "Add a phone number the rider can call."};
  if (!d.town || !d.area) return {error: "Add your district or town and your area."};
  if (!d.address && d.lat === null) return {error: "Add a street or landmark, or share your current location."};
  return {delivery: d};
}

export function mapsLink(d: Partial<Delivery>) {
  if (typeof d.lat === "number" && typeof d.lng === "number") return `https://www.google.com/maps?q=${d.lat},${d.lng}`;
  const q = [d.address, d.area, d.town].filter(Boolean).join(", ");
  return q ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q + ", Uganda") : null;
}

export function placeLine(d: Partial<Delivery>) {
  return [d.address, d.area, d.town].filter(Boolean).join(", ");
}
