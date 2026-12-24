"use server";
import { syncGoogle } from "@/lib/google-calendar";
import { after } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { db, field, uuid } from "@/lib/programs";
import { notice, statuses, safeDay, safeLink } from "@/lib/consultations";
import { revalidatePath } from "next/cache";
const refresh = (id: string) => {
  revalidatePath("/studio/accountability");
  revalidatePath("/chats/consultation/" + id);
  revalidatePath("/studio/calendar");
  revalidatePath("/studio/consultations");
  revalidatePath("/studio/consultations/" + id);
  revalidatePath("/customer/consultations");
  revalidatePath("/customer/consultations/" + id);
  revalidatePath("/customer");
  revalidatePath("/notifications");
  revalidatePath("/studio/notifications");
};
export async function claim(f: FormData) {
  const u = await requireAdmin(),
    id = uuid(f.get("consultation"));
  const s = db();
  const r =
    await s`with changed as(update ella.goal_consultations set assigned_to=${u.id}::uuid,status=case when status='Submitted' then 'In review' else status end,updated_at=now() where id=${id}::uuid and assigned_to is null and status<>'Closed' returning id) insert into ella.consultation_messages(consultation_id,author_id,author_role,kind,body) select id,${u.id}::uuid,'Ella','Status','An Ella advisor has taken your consultation into review.' from changed returning id`;
  if (r.length)
    after(async () => {
      await notice(id, u.id, "member", "Ella is reviewing your goal");
    });
  if (!r.length)
    return "Nothing changed. Check the current status and try again.";
  refresh(id);
  return null;
}
export async function updateStatus(f: FormData) {
  const u = await requireAdmin(),
    id = uuid(f.get("consultation")),
    status = field(f, "status", 40);
  if (!statuses.includes(status)) return "Check the fields and try again.";
  const s = db();
  const r =
    await s`with changed as(update ella.goal_consultations set status=${status},closed_at=case when ${status}='Closed' then now() else null end,updated_at=now(),assigned_to=coalesce(assigned_to,${u.id}::uuid) where id=${id}::uuid and status<>${status} returning id), meetings as(update ella.consultation_appointments a set status=case when a.status='Confirmed' and a.starts_at<=now() then 'Completed' else 'Cancelled' end from changed c where ${status}='Closed' and a.consultation_id=c.id and a.status not in ('Cancelled','Completed') returning a.status) insert into ella.consultation_messages(consultation_id,author_id,author_role,kind,body) select id,${u.id}::uuid,'Ella','Status',${"Consultation status updated: " + status}||case when exists(select 1 from meetings where status='Cancelled') then '. The appointment was cancelled.' else '' end from changed returning id`;
  if (r.length)
    after(async () => {
      await notice(id, u.id, "member", "Consultation status updated");
    });
  if (!r.length)
    return "Nothing changed. Check the current status and try again.";
  refresh(id);
  return null;
}
export async function reply(f: FormData) {
  const u = await requireAdmin(),
    id = uuid(f.get("consultation")),
    body = field(f, "body", 5000);
  if (!body) return "Write a reply first.";
  const s = db();
  const r =
    await s`with inserted as(insert into ella.consultation_messages(consultation_id,author_id,author_role,body) select id,${u.id}::uuid,'Ella',${body} from ella.goal_consultations where id=${id}::uuid and status<>'Closed' returning consultation_id) update ella.goal_consultations c set updated_at=now(),assigned_to=coalesce(assigned_to,${u.id}::uuid),status=case when c.status='Submitted' then 'In review' else c.status end from inserted i where c.id=i.consultation_id returning c.id`;
  if (r.length)
    after(async () => {
      await notice(id, u.id, "member", "Ella has replied to your consultation");
    });
  if (!r.length)
    return "Nothing changed. Check the current status and try again.";
  refresh(id);
  return null;
}
export async function addStep(f: FormData) {
  const u = await requireAdmin(),
    id = uuid(f.get("consultation")),
    title = field(f, "title", 150),
    details = field(f, "details", 2000),
    due = safeDay(field(f, "due", 10));
  if (!title) return "Enter an action title.";
  const s = db();
  const r =
    await s`with added as(insert into ella.consultation_actions(consultation_id,title,details,due_date) select id,${title},${details},${due}::date from ella.goal_consultations where id=${id}::uuid and status<>'Closed' returning consultation_id) update ella.goal_consultations c set status='Action plan',updated_at=now(),assigned_to=coalesce(assigned_to,${u.id}::uuid) from added a where c.id=a.consultation_id returning c.id`;
  if (r.length)
    after(async () => {
      await notice(
        id,
        u.id,
        "member",
        "Ella added an action to your goal plan",
      );
    });
  if (!r.length)
    return "Nothing changed. Check the current status and try again.";
  refresh(id);
  return null;
}
export async function proposeMeeting(f: FormData) {
  const u = await requireAdmin(),
    id = uuid(f.get("consultation")),
    raw = field(f, "start", 30),
    venue = field(f, "venue", 250),
    url = safeLink(field(f, "url", 1500)),
    minutes = Number(f.get("minutes"));
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(raw) ||
    !venue ||
    !Number.isInteger(minutes) ||
    minutes < 15 ||
    minutes > 180
  )
    return "Check the fields and try again.";
  const start = new Date(raw + "+03:00");
  if (!Number.isFinite(start.valueOf()) || start.valueOf() <= Date.now())
    return "Choose a future time in Kampala.";
  if (!(await syncGoogle(true)))
    return "Calendar unavailable. Please try again.";
  const s = db(),
    appointment = crypto.randomUUID(),
    from = start.toISOString(),
    to = new Date(start.valueOf() + minutes * 60000).toISOString();
  // The new time replaces one still waiting for an answer. If it can't be saved, the last query fails and nothing changes.
  let r: Record<string, unknown>[];
  try {
    [, r] = await s.transaction([
      s`update ella.consultation_appointments set status='Cancelled' where consultation_id=${id}::uuid and status in ('Proposed','Reschedule requested')`,
      s`with added as(insert into ella.consultation_appointments(id,consultation_id,starts_at,ends_at,venue,meeting_url) select ${appointment}::uuid,id,${from}::timestamptz,${to}::timestamptz,${venue},${url} from ella.goal_consultations where id=${id}::uuid and status<>'Closed' and not exists(select 1 from ella.program_sessions a where a.cancelled_at is null and a.starts_at<${to}::timestamptz and a.ends_at>${from}::timestamptz) and ella.google_clear(${from}::timestamptz,${to}::timestamptz) returning consultation_id) update ella.goal_consultations c set updated_at=now(),assigned_to=coalesce(assigned_to,${u.id}::uuid) from added a where c.id=a.consultation_id returning c.id`,
      s`select 1/count(*) from ella.consultation_appointments where id=${appointment}::uuid`,
    ]);
  } catch (e) {
    if (["23P01", "22012"].includes((e as { code: string }).code))
      return "Time unavailable or consultation closed. Check the calendar.";
    throw e;
  }
  if (r.length)
    after(async () => {
      await notice(
        id,
        u.id,
        "member",
        "Ella proposed a consultation appointment",
        appointment,
      );
    });
  if (!r.length)
    return "Nothing changed. Check the current status and try again.";
  refresh(id);
  return null;
}
export async function manageMeeting(f: FormData) {
  const u = await requireAdmin(),
    id = uuid(f.get("consultation")),
    appointment = uuid(f.get("appointment")),
    choice = field(f, "status", 40),
    reopen = choice === "Reopen",
    status = reopen ? "Cancelled" : choice;
  if (!["Cancelled", "Completed"].includes(status))
    return "Check the fields and try again.";
  const s = db();
  const r =
    await s`update ella.consultation_appointments a set status=${status} from ella.goal_consultations c where c.id=a.consultation_id and c.id=${id}::uuid and a.id=${appointment}::uuid and a.status not in ('Cancelled','Completed') and (${status}='Cancelled' or (a.status='Confirmed' and a.starts_at<=now())) returning a.id`;
  if (r.length) {
    await s`update ella.goal_consultations set updated_at=now() where id=${id}::uuid`;
    if (reopen)
      await s`insert into ella.coaching_slots(owner_id,starts_at,ends_at,venue,meeting_url) select ${u.id}::uuid,starts_at,ends_at,venue,meeting_url from ella.consultation_appointments where id=${appointment}::uuid and starts_at>now() on conflict do nothing`;
    after(async () => {
      await notice(
        id,
        u.id,
        "member",
        "Consultation appointment " + status.toLowerCase(),
        appointment,
      );
    });
  }
  if (!r.length)
    return "Nothing changed. Check the current status and try again.";
  refresh(id);
  return null;
}
export async function setFee(f: FormData) {
  const u = await requireAdmin(),
    id = uuid(f.get("consultation")),
    raw = field(f, "fee", 20).replace(/[,\s]/g, "");
  const fee = raw ? Math.round(Number(raw)) : null;
  if (fee !== null && !(Number.isFinite(fee) && fee > 0 && fee <= 100000000))
    return "Enter a valid fee in UGX, for example 50000.";
  const r =
    await db()`update ella.goal_consultations set fee_ugx=${fee},updated_at=now() where id=${id}::uuid and fee_ugx is distinct from ${fee}::bigint and not exists(select 1 from ella.payments where kind='consultation' and ref_id=${id}::uuid and status in ('Submitted','Confirmed')) returning id`;
  if (r[0] && fee !== null)
    after(async () => {
      await notice(
        id,
        u.id,
        "member",
        "Payment requested for your consultation",
      );
    });
  if (!r.length)
    return "Nothing changed. Check the current status and try again.";
  refresh(id);
  revalidatePath("/studio/payments");
  return null;
}
