"use server";
import { after } from "next/server";
import {
  customer,
  categories,
  formats,
  notice,
  sendConsultationEmails,
} from "@/lib/consultations";
import { db, field, uuid } from "@/lib/programs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
const refresh = (id: string) => {
  revalidatePath("/customer");
  revalidatePath("/customer/consultations");
  revalidatePath("/customer/consultations/" + id);
  revalidatePath("/studio/consultations");
  revalidatePath("/studio/consultations/" + id);
  revalidatePath("/notifications");
  revalidatePath("/studio/notifications");
};
export async function submitConsultation(f: FormData) {
  const u = await customer(),
    // From a question on the home page: the goal is created together with the request.
    title = field(f, "title", 150),
    fresh = f.has("new_goal"),
    goal = uuid(f.get(fresh ? "new_goal" : "goal")),
    form = "/customer/consultations/new?" + (fresh ? "ask=" + encodeURIComponent(field(f, "ask", 90)) : "goal=" + goal),
    category = field(f, "category", 60),
    context = field(f, "context", 4000),
    barriers = field(f, "barriers", 3000),
    support = field(f, "support", 3000),
    format = field(f, "format", 60);
  if (
    !categories.includes(category) ||
    !formats.includes(format) ||
    (fresh && !title) ||
    !context ||
    !support ||
    f.get("consent") !== "yes"
  )
    redirect(form + "&error=invalid");
  const s = db();
  // The goal's ID comes from the form, so sending the same form twice cannot create two goals.
  const r = fresh
    ? await s`with goal as (insert into ella.plans(id,user_id,title,share_progress) select ${goal}::uuid,${u.id}::uuid,${title},${f.has("share")} from ella.consultation_pricing rate where rate.id and rate.version::text=${field(f, "quote", 40)} on conflict do nothing returning id,user_id,title,next_action), created as (insert into ella.goal_consultations(round_no,goal_id,user_id,goal_title,goal_next_action,category,context,barriers,desired_support,preferred_format,fee_ugx) select 1,g.id,g.user_id,g.title,g.next_action,${category},${context},${barriers},${support},${format},nullif(rate.amount,0) from goal g cross join ella.consultation_pricing rate where rate.id returning id,goal_title), notified as (insert into ella.community_notifications(user_id,title,body,action_path) select a.user_id,'New goal consultation',coalesce((select display_name from ella.profiles where user_id=${u.id}::uuid),'A member')||' asked for guidance on “'||c.goal_title||'”.','/studio/consultations/'||c.id::text from created c cross join ella.consultation_admin_recipients() a where a.user_id<>${u.id}::uuid returning id) select c.id,coalesce((select json_agg(id) from notified),'[]'::json) as notification_ids from created c`
    : await s`with created as (insert into ella.goal_consultations(round_no,goal_id,user_id,goal_title,goal_next_action,goal_target_date,category,context,barriers,desired_support,preferred_format,fee_ugx) select coalesce(p.round_no,0)+1,p.id,p.user_id,p.title,p.next_action,p.target_date,${category},${context},${barriers},${support},${format},nullif(rate.amount,0) from ella.target_summary p cross join ella.consultation_pricing rate where rate.id and rate.version::text=${field(f, "quote", 40)} and p.id=${goal}::uuid and p.user_id=${u.id}::uuid and p.completed_at is null and p.can_request and coalesce(p.round_no,0)+1=${Number(f.get("round") || 1)}::int on conflict do nothing returning id,goal_id,goal_title), sharing as(update ella.plans set share_progress=${f.has("share")} where id in(select goal_id from created)), notified as(insert into ella.community_notifications(user_id,title,body,action_path) select a.user_id,'New goal consultation',coalesce((select display_name from ella.profiles where user_id=${u.id}::uuid),'A member')||' asked for guidance on “'||c.goal_title||'”.', '/studio/consultations/'||c.id::text from created c cross join ella.consultation_admin_recipients() a where a.user_id<>${u.id}::uuid returning id) select c.id,coalesce((select json_agg(id) from notified),'[]'::json) as notification_ids from created c`;
  if (!r.length) {
    const [rate] =
      await s`select version from ella.consultation_pricing where id`;
    if (rate.version !== f.get("quote"))
      redirect(form + "&error=price");
  }
  const existing =
    r[0] ||
    (
      await s`select id from ella.goal_consultations where goal_id=${goal}::uuid and user_id=${u.id}::uuid order by round_no desc limit 1`
    )[0];
  if (!existing) {
    const [current] =
      await s`select version from ella.consultation_pricing where id`;
    if (current.version !== f.get("quote"))
      redirect(form + "&error=price");
    redirect("/customer/consultations/new?error=goal");
  }
  if (r[0])
    await sendConsultationEmails(
      (r[0].notification_ids as string[]).map((id) => ({ id })),
      "New goal consultation",
    );
  refresh(existing.id);
  if (r.length && format !== "Written guidance")
    redirect("/customer/targets/" + goal + "#booking");
  redirect("/customer/consultations/" + existing.id);
}
export async function memberMessage(f: FormData) {
  const u = await customer(),
    id = uuid(f.get("consultation")),
    body = field(f, "body", 5000);
  if (!body) return "Write a reply first.";
  const s = db();
  const r =
    await s`with inserted as(insert into ella.consultation_messages(consultation_id,author_id,author_role,body,kind) select id,${u.id}::uuid,'Member',${body},'Update' from ella.goal_consultations where id=${id}::uuid and user_id=${u.id}::uuid and status<>'Closed' returning consultation_id) update ella.goal_consultations c set updated_at=now() from inserted i where c.id=i.consultation_id returning c.id`;
  if (!r.length) return "This conversation is closed.";
  after(async () => {
    await notice(id, u.id, "admins", "New consultation message");
  });
  refresh(id);
  revalidatePath("/chats/consultation/" + id);
  return null;
}
export async function toggleStep(f: FormData) {
  const u = await customer(),
    id = uuid(f.get("consultation")),
    step = uuid(f.get("step")),
    done = f.get("done") === "yes";
  const s = db();
  const r =
    await s`update ella.consultation_actions a set completed_at=case when ${done} then now() else null end from ella.goal_consultations c where c.id=a.consultation_id and c.id=${id}::uuid and c.user_id=${u.id}::uuid and c.status<>'Closed' and a.id=${step}::uuid and ((a.completed_at is null)=${done}) returning a.id`;
  if (r.length) {
    await s`update ella.goal_consultations set updated_at=now() where id=${id}::uuid`;
    if (done) await notice(id, u.id, "admins", "Consultation action completed");
  }
  refresh(id);
}
export async function respondAppointment(f: FormData) {
  const u = await customer(),
    id = uuid(f.get("consultation")),
    appointment = uuid(f.get("appointment")),
    decision = field(f, "decision", 40);
  if (!["Confirmed", "Reschedule requested"].includes(decision)) return;
  const s = db();
  const r =
    await s`update ella.consultation_appointments a set status=${decision} from ella.goal_consultations c where c.id=a.consultation_id and c.id=${id}::uuid and c.user_id=${u.id}::uuid and c.status<>'Closed' and a.id=${appointment}::uuid and a.status in ('Proposed','Confirmed') and a.starts_at>now() and a.status<>${decision} returning a.id`;
  if (r.length) {
    await s`update ella.goal_consultations set updated_at=now() where id=${id}::uuid`;
    await notice(
      id,
      u.id,
      "admins",
      decision === "Confirmed"
        ? "Consultation appointment confirmed"
        : "Consultation reschedule requested",
      appointment,
    );
  }
  refresh(id);
}
