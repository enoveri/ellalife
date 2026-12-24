import Link from "next/link";
import {notFound} from "next/navigation";
import {requireAdmin} from "@/lib/auth/admin";
import {db, uuid, date} from "@/lib/programs";
import {cbox, cin, primary} from "@/lib/consultations";
import {recentCheckins, streak, todayEAT, shortDay, mood as moodOf, energyLabel} from "@/lib/checkins";
import {ugx, orderNumber, orderMoney} from "@/lib/payments";
import {CheckinChart} from "@/components/checkin-chart";
import {addClientNote, deleteClientNote, grantProgramAccess, removeProgramAccess} from "../actions";
import {recordPayment} from "../../payments/actions";
import {payerLine} from "@/lib/payments";
import {StudioFlash} from "@/components/studio-flash";
import {PaymentEditor} from "@/components/payment-editor";
import {ManualPaymentFields} from "@/components/manual-payment-fields";
import {secondary} from "@/lib/consultations";
import {ArrowLeft, Share2, Activity, Target, BookOpen, MessageCircle, Wallet, NotebookPen, LockKeyhole, Phone, Mail} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function Client({params, searchParams}: {params: Promise<{id: string}>; searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const admin = await requireAdmin();
  let id: string;
  try { id = uuid((await params).id); } catch { notFound(); }
  const s = db();
  const p = (await s`select * from ella.profiles where user_id = ${id}::uuid`)[0];
  if (!p) notFound();
  const q = await searchParams;
  const [contact, checkins, st, goals, programs, consultations, payments, orders, notes, shared, catalog] = await Promise.all([
    s`select * from ella.client_contact(${admin.id}::uuid, ${id}::uuid)`,
    recentCheckins(id, 60, true),
    streak(id),
    s`select g.id, g.title, g.next_action, g.target_date, g.completed_at,
        (select count(*)::int from ella.daily_checkins c where c.focus_plan_id = g.id) as focus_days
      from ella.plans g where g.share_progress and g.user_id = ${id}::uuid order by g.completed_at nulls first, g.target_date nulls last limit 50`,
    s`select pr.id, pr.title, e.enrolled_at,
        (select count(*)::int from ella.program_lessons l where l.program_id = pr.id and l.archived_at is null) as total,
        (select count(*)::int from ella.program_progress r join ella.program_lessons l on l.id = r.lesson_id
          where r.user_id = ${id}::uuid and l.program_id = pr.id and l.archived_at is null) as done,
        (select count(*)::int from ella.program_attendance a join ella.program_sessions m on m.id = a.session_id
          where a.user_id = ${id}::uuid and m.program_id = pr.id) as attended,
        (select count(*)::int from ella.program_sessions m where m.program_id = pr.id and m.cancelled_at is null and m.starts_at <= now()) as held
      from ella.program_enrollments e join ella.programs pr on pr.id = e.program_id
      where e.user_id = ${id}::uuid order by e.enrolled_at desc`,
    s`select c.id, c.goal_title, c.status, c.updated_at, c.fee_ugx,
        exists (select 1 from ella.payments x where x.kind = 'consultation' and x.ref_id = c.id and x.status = 'Confirmed') as paid
      from ella.goal_consultations c where c.user_id = ${id}::uuid order by c.updated_at desc limit 20`,
    s`select x.*, pr.title as program, c.goal_title as goal
      from ella.payments x
      left join ella.programs pr on x.kind = 'program' and pr.id = x.ref_id
      left join ella.goal_consultations c on x.kind = 'consultation' and c.id = x.ref_id
      where x.user_id = ${id}::uuid order by x.created_at desc limit 15`,
    s`select o.id, o.status, o.payment_status, o.payment_method, o.subtotal, o.delivery_fee, o.created_at, (select coalesce(sum(x.amount_ugx), 0) from ella.payments x where x.kind = 'order' and x.ref_id = o.id and x.status = 'Confirmed') as received from ella.orders o where o.user_id = ${id}::uuid order by o.created_at desc limit 10`,
    s`select n.id, n.body, n.created_at, a.display_name as author from ella.client_notes n
      left join ella.profiles a on a.user_id = n.author_id where n.client_id = ${id}::uuid order by n.created_at desc limit 100`,
    // Only entries the member chose to share. Private entries are never read here.
    s`select j.id, j.title, j.body, j.prompt, j.shared_at, j.created_at, g.title as goal from ella.journal_entries j
      left join ella.plans g on g.id = j.plan_id where j.user_id = ${id}::uuid and j.shared_at is not null order by j.shared_at desc limit 30`,
    s`select id, title, price_ugx, published from ella.programs order by published desc, title limit 200`,
  ]);
  const enrolled = new Set(programs.map(x => String(x.id)));
  const back = "/studio/clients/" + id;
  const owed = [
    ...orders.filter(o => o.payment_status === "Pending" && o.status !== "Cancelled")
      .map(o => ({v: "order:" + o.id, label: `Order #${orderNumber(String(o.id))} · ${ugx(orderMoney(o as unknown as Parameters<typeof orderMoney>[0]).due)}${o.payment_method === "cod" ? " · cash on delivery" : ""}`})),
    ...consultations.filter(c => c.fee_ugx && !c.paid).map(c => ({v: "consultation:" + c.id, label: `Consultation: ${c.goal_title} · ${ugx(c.fee_ugx)}`})),
    ...catalog.filter(x => !enrolled.has(String(x.id)) && Number(x.price_ugx) > 0).map(x => ({v: "program:" + x.id, label: `Program: ${x.title} · ${ugx(x.price_ugx)}`})),
  ];
  const email = contact[0]?.email as string | undefined;
  const joined = contact[0]?.joined || p.created_at;
  const interests = Array.isArray(p.interests) ? (p.interests as string[]) : [];
  const today = todayEAT();
  const last30 = checkins.filter(c => c.day > new Date(Date.now() + 3 * 3600_000 - 30 * 86400_000).toISOString().slice(0, 10));
  const withWords = [...checkins].reverse().filter(c => c.note || c.focus).slice(0, 12);
  const active = goals.filter(g => !g.completed_at), done = goals.filter(g => g.completed_at);
  const h2 = "flex items-center gap-2 font-display text-2xl";

  return (
    <section className="mx-auto max-w-5xl space-y-5 p-5 py-8">
      <Link href="/studio/clients" className="ui-link"><ArrowLeft size={16} /> All clients</Link>
      <header className="flex flex-wrap items-start gap-4">
        <div className="grid size-16 shrink-0 place-items-center rounded-full bg-[#F6DAD5] text-2xl font-semibold text-[#9D4455]">{(p.display_name || "E").slice(0, 1).toUpperCase()}</div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-xs uppercase tracking-widest text-[#9D4455]">Client profile</p>
          <h1 className="font-display text-4xl break-words">{p.display_name || "Ella member"}</h1>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {p.phone && <a className="inline-flex items-center gap-1 underline" href={"tel:" + String(p.phone).replace(/[^+0-9]/g, "")}><Phone size={14} />{p.phone}</a>}
            {email && <a className="inline-flex items-center gap-1 break-all underline" href={"mailto:" + email}><Mail size={14} />{email}</a>}
          </p>
          <p className="text-xs text-[#785c58]">{[p.city, p.country_code, p.gender && p.gender !== "Prefer not to say" ? p.gender : null].filter(Boolean).join(" · ")}{joined ? " · Joined " + date(joined).replace(/,.*$/, "") : ""}</p>
        </div>
      </header>
      <StudioFlash error={q.error} saved={q.saved} />
      {(p.personal_intention || interests.length > 0) && (
        <div className={cbox}>
          {p.personal_intention && <p className="border-l-2 border-[#9D4455] pl-3 italic break-words">"{p.personal_intention}"</p>}
          {interests.length > 0 && <div className="flex flex-wrap gap-2">{interests.map(x => <span key={x} className="rounded-full bg-[#F6DAD5] px-3 py-1 text-xs">{x}</span>)}</div>}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <div className={cbox}>
            <h2 className={h2}><Activity size={22} /> Check-ins</h2>
            <p className="text-sm">{st.streak > 0 ? `${st.streak}-day streak · ` : ""}{st.total} days in total{checkins.length ? " · last on " + shortDay(checkins[checkins.length - 1].day) : ""}</p>
            <CheckinChart checkins={last30} end={today} />
            <h3 className="pt-2 text-sm font-semibold">What they shared</h3>
            {!withWords.length && <p className="text-sm text-[#785c58]">No notes in the last 60 days.</p>}
            {withWords.map(c => {
              const m = moodOf(c.mood);
              return (
                <article key={c.day} className="space-y-1 border-t border-[#E8BAB9] pt-2 text-sm">
                  <p className="flex flex-wrap justify-between gap-2 text-xs text-[#785c58]"><span>{shortDay(c.day)}</span><span>{m ? m.emoji + " " + m.label : ""}{c.energy ? " · energy " + energyLabel(c.energy)?.toLowerCase() : ""}</span></p>
                  {c.focus && <p className="text-xs">Focus: <strong>{c.focus}</strong></p>}
                  {c.note && <p className="whitespace-pre-wrap break-words">{c.note}</p>}
                </article>
              );
            })}
          </div>

          <div id="shared" className={cbox}>
            <h2 className={h2}><Share2 size={22} /> Shared reflections</h2>
            <p className="text-xs text-[#785c58]">Journal entries this client chose to share with you. Their private entries are not shown.</p>
            {!shared.length && <p className="text-sm text-[#785c58]">Nothing shared yet.</p>}
            {shared.map(j => (
              <details key={j.id} className="border-t border-[#E8BAB9] pt-2 text-sm" open={shared.length === 1}>
                <summary className="cursor-pointer"><strong>{j.title || String(j.body).split("\n")[0].slice(0, 70)}</strong> <span className="text-xs text-[#785c58]">· shared {date(j.shared_at)}</span></summary>
                <div className="mt-2 space-y-1">
                  {j.prompt && <p className="text-xs italic text-[#785c58]">{j.prompt}</p>}
                  {j.goal && <p className="text-xs">Goal: <strong>{j.goal}</strong></p>}
                  <p className="whitespace-pre-wrap break-words">{j.body}</p>
                </div>
              </details>
            ))}
          </div>

          <div className={cbox}>
            <h2 className={h2}><Target size={22} /> Shared targets</h2>
            {!goals.length && <p className="text-sm text-[#785c58]">No targets shared for progress tracking.</p>}
            {active.map(g => (
              <article key={g.id} className="space-y-1 border-t border-[#E8BAB9] pt-2 text-sm">
                <p className="font-semibold">{g.title}</p>
                <p className="text-xs text-[#785c58]">{[g.next_action ? "Next: " + g.next_action : null, g.target_date ? "Target " + String(g.target_date).slice(0, 10) : null, g.focus_days ? `focused on ${g.focus_days} day${g.focus_days === 1 ? "" : "s"}` : null].filter(Boolean).join(" · ")}</p>
              </article>
            ))}
            {done.length > 0 && <p className="border-t border-[#E8BAB9] pt-2 text-xs text-[#785c58]">Completed: {done.map(g => g.title).join(", ")}</p>}
          </div>

          <div className={cbox}>
            <h2 className={h2}><BookOpen size={22} /> Programs</h2>
            {!programs.length && <p className="text-sm text-[#785c58]">Not enrolled in any program.</p>}
            {programs.map(x => (
              <article key={x.id} className="space-y-1 border-t border-[#E8BAB9] pt-2 text-sm">
                <Link className="font-semibold underline" href={"/studio/programs/" + x.id}>{x.title}</Link>
                <progress className="w-full accent-[#9D4455]" value={x.done} max={Math.max(1, x.total)} />
                <p className="text-xs text-[#785c58]">{x.done}/{x.total} lessons · attended {x.attended} of {x.held} sessions held</p>
                <form action={removeProgramAccess}>
                  <input type="hidden" name="client" value={id} />
                  <input type="hidden" name="program" value={x.id} />
                  <button className="text-xs text-[#9D4455] underline">Remove access</button>
                </form>
              </article>
            ))}
            {catalog.some(x => !enrolled.has(String(x.id))) && (
              <details className="dash-add">
                <summary>Give access to a program</summary>
                <form action={grantProgramAccess} className="flex flex-wrap gap-2 pt-2">
                  <input type="hidden" name="client" value={id} />
                  <select name="program" required className={cin + " min-w-0 flex-1"} aria-label="Program">
                    {catalog.filter(x => !enrolled.has(String(x.id))).map(x => <option key={x.id} value={x.id}>{x.title}{x.published ? "" : " (draft)"}{Number(x.price_ugx) > 0 ? " · " + ugx(x.price_ugx) : " · free"}</option>)}
                  </select>
                  <button className={secondary}>Give access</button>
                </form>
                <p className="pt-2 text-xs text-[#785c58]">No payment needed. If they paid you, record it below instead: that gives access too.</p>
              </details>
            )}
          </div>
        </div>

        <aside className="min-w-0 space-y-4">
          <div className={cbox}>
            <h2 className={h2}><NotebookPen size={22} /> Coach notes</h2>
            <p className="flex items-center gap-1 text-xs text-[#785c58]"><LockKeyhole size={13} /> Private to Ella admins. The client never sees these.</p>
            <form action={addClientNote} className="space-y-2">
              <input type="hidden" name="client" value={id} />
              <textarea name="body" required maxLength={4000} rows={3} className={cin} placeholder="Session notes, observations, what to follow up on…" />
              <button className={primary}>Save note</button>
            </form>
            {notes.map(n => (
              <article key={n.id} className="space-y-1 border-t border-[#E8BAB9] pt-2 text-sm">
                <p className="whitespace-pre-wrap break-words">{n.body}</p>
                <div className="flex items-center justify-between gap-2 text-xs text-[#785c58]">
                  <span>{date(n.created_at)}{n.author ? " · " + n.author : ""}</span>
                  <form action={deleteClientNote}>
                    <input type="hidden" name="client" value={id} />
                    <input type="hidden" name="note" value={n.id} />
                    <button className="underline">Delete</button>
                  </form>
                </div>
              </article>
            ))}
          </div>

          <div className={cbox}>
            <h2 className={h2}><MessageCircle size={22} /> Consultations</h2>
            {!consultations.length && <p className="text-sm text-[#785c58]">No consultations yet.</p>}
            {consultations.map(c => (
              <Link key={c.id} href={"/studio/consultations/" + c.id} className="block border-t border-[#E8BAB9] pt-2 text-sm">
                <span className="font-semibold underline">{c.goal_title}</span>
                <span className="block text-xs text-[#785c58]">{c.status} · updated {date(c.updated_at)}{c.fee_ugx ? " · " + ugx(c.fee_ugx) + (c.paid ? " paid" : " unpaid") : ""}</span>
              </Link>
            ))}
          </div>

          <div className={cbox}>
            <h2 className={h2}><Wallet size={22} /> Payments & orders</h2>
            {!payments.length && !orders.length && <p className="text-sm text-[#785c58]">No payments yet.</p>}
            {payments.map(x => (
              <div key={x.id} className="space-y-1 border-t border-[#E8BAB9] pt-2 text-sm">
                <p><strong>{ugx(x.amount_ugx)}</strong> · {x.status}</p>
                <p className="text-xs text-[#785c58]">{x.kind === "program" ? "Program: " + (x.program || "removed") : x.kind === "consultation" ? "Consultation: " + (x.goal || "removed") : "Order #" + orderNumber(String(x.ref_id))} · {payerLine(x)} · {date(x.created_at)}{x.recorded_by ? " · recorded by admin" : ""}</p>
                <PaymentEditor p={x as Parameters<typeof PaymentEditor>[0]["p"]} back={back} />
              </div>
            ))}
            {orders.map(o => (
              <Link key={o.id} href={"/studio/orders/" + o.id} className="block border-t border-[#E8BAB9] pt-2 text-sm">
                <span className="underline">Order #{orderNumber(String(o.id))}</span> · {ugx(Number(o.subtotal) + Number(o.delivery_fee || 0))} · {o.status}{o.status === "Cancelled" ? "" : o.payment_status === "Pending" ? (o.payment_method === "cod" ? " · cash on delivery, unpaid" : " · unpaid") : ""}
              </Link>
            ))}
            {owed.length > 0 && (
              <details className="dash-add">
                <summary>Record a payment you received</summary>
                <form action={recordPayment} className="space-y-3 pt-2">
                  <input type="hidden" name="user" value={id} />
                  <input type="hidden" name="back" value={back} />
                  <label className="block text-sm">What it's for
                    <select name="for" required className={cin}>{owed.map(o => <option key={o.v} value={o.v}>{o.label}</option>)}</select>
                  </label>
                  <ManualPaymentFields d={{payer_name: p.display_name, payer_phone: p.phone}} amountHint="Leave blank for the full price" />
                  <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="separate" className="mt-1" /> This is a different payment from one already waiting to be confirmed</label>
                  <p className="text-xs text-[#785c58]">It counts as confirmed straight away: programs open, orders are marked paid, and the client is notified.</p>
                  <button className={secondary + " w-full"}>Record payment</button>
                </form>
              </details>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}

