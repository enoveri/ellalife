import {db, date} from "@/lib/programs";
import {ugx} from "@/lib/payments";

const LABEL: Record<string, string> = {
  status: "Status", payment_status: "Payment", payment_method: "Pays by", delivery_fee: "Delivery fee", subtotal: "Subtotal", note: "Note",
  amount_ugx: "Amount", method: "Method", network: "Network", payer_phone: "Paid from", payer_name: "Payer name", transaction_id: "Transaction ID",
  review_note: "Note",
};
const MONEY = new Set(["delivery_fee", "subtotal", "amount_ugx", "amount"]);

function show(k: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "blank";
  if (typeof v === "object") { const o = v as {qty?: number; price?: number}; return `${o.qty} × ${ugx(o.price)}`; }
  if (k === "payment_method") return v === "cod" ? "cash on delivery" : "mobile money";
  return MONEY.has(k) ? ugx(v) : String(v);
}

function describe(detail: Record<string, unknown>) {
  return Object.entries(detail)
    .filter(([k]) => k !== "payment" && k !== "user" && k !== "ref")
    .map(([k, v]) => {
      const name = k.startsWith("delivery.") ? "Delivery " + k.slice(9) : k.startsWith("item.") ? "Item " + k.slice(5) : LABEL[k] || k;
      const c = v as {from?: unknown; to?: unknown};
      return c && typeof c === "object" && "to" in c ? `${name}: ${show(k, c.from)} → ${show(k, c.to)}` : `${name}: ${show(k, v)}`;
    }).join(" · ");
}

/** Who changed what and when, for an order, a payment or a program's access. */
export async function AuditList({entity, id, user}: {entity: string; id: string; user?: string}) {
  const rows = await db()`select a.action, a.detail, a.created_at, p.display_name as actor
    from ella.audit_log a left join ella.profiles p on p.user_id = a.actor
    where a.entity = ${entity} and a.entity_id = ${id}::uuid and (${user ?? null}::text is null or a.detail->>'user' = ${user ?? null})
    order by a.created_at desc limit 50`;
  if (!rows.length) return <p className="text-sm text-[#785c58]">No manual changes yet.</p>;
  return (
    <ol className="space-y-2">
      {rows.map((r, i) => (
        <li key={i} className="border-t border-[#E8BAB9] pt-2 text-sm">
          <p><strong>{r.action[0].toUpperCase() + r.action.slice(1)}</strong> {describe((r.detail || {}) as Record<string, unknown>)}</p>
          <p className="text-xs text-[#785c58]">{r.actor || "Ella admin"} · {date(r.created_at)}</p>
        </li>
      ))}
    </ol>
  );
}
