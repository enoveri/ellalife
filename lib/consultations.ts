import "server-only";import {Say} from "@/lib/say";import {getAccountEntry} from "@/lib/auth/entry";import {db} from "@/lib/programs";import {redirect} from "next/navigation";import {deliverNotifications} from "@/lib/notification-deliver";
export const categories=["Career & business","Discipline & habits","Personal growth","Wellness","Organization & planning","Relationships","Other"];export const formats=["Written guidance","Online consultation","Physical consultation","Flexible"];export const statuses=["Submitted","In review","Action plan","Follow-up","Closed"];export const cbox="ui-card p-4 space-y-3";export const cin="ui-input";export const primary="ui-btn";export const secondary="ui-btn-secondary";
export async function customer(){const e=await getAccountEntry();if(!e)redirect("/auth");if(e.admin||e.company||!e.customerReady)redirect(e.nextPath);return e.user;}
export async function sendConsultationEmails(rows:{id?:string}[],subject:string){try{await deliverNotifications(rows.map(r=>String(r.id)),subject)}catch{}}
/** Tells Ella or the member about a change to a consultation. Pass the appointment when the notice is about one. */
export async function notice(cid:string,actor:string,to:"admins"|"member",title:string,appointment:string|null=null){
 const s=db(),admins=to==="admins",path=(admins?"/studio/consultations/":"/customer/consultations/")+cid;
 const rows=await s`insert into ella.community_notifications(user_id,title,body,action_path,appointment_id)
  select r.uid,${title},case when ${admins} then coalesce(p.display_name,'Ella member')||' · ' else '' end||c.goal_title||coalesce(' · '||to_char(a.starts_at at time zone 'Africa/Kampala','Dy FMDD Mon, HH24:MI')||' EAT',''),${path},a.id
  from ella.goal_consultations c left join ella.profiles p on p.user_id=c.user_id
  left join ella.consultation_appointments a on a.id=${appointment}::uuid and a.consultation_id=c.id
  cross join lateral (select user_id as uid from ella.consultation_admin_recipients() where ${admins} union all select c.user_id where not ${admins}) r
  where c.id=${cid}::uuid and r.uid<>${actor}::uuid returning id`;
 await sendConsultationEmails(rows,title);
}
export const localInput=(x:unknown)=>new Date(new Date(String(x)).valueOf()+3*3600000).toISOString().slice(0,16);
export function safeDay(x:string){if(!x)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(x))throw new Say("Enter a valid date.");const d=new Date(x+"T00:00:00Z");if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==x)throw new Say("Enter a valid date.");return x;}
export function safeLink(x:string){if(!x)return null;let u:URL;try{u=new URL(x)}catch{throw new Say("Use a link that starts with https://")}if(u.protocol!=="https:"||u.username||u.password)throw new Say("Use a link that starts with https://");return u.href;}

export async function consultationPrice(){
 const [row]=await db()`select amount,version from ella.consultation_pricing where id`
 return {amount:Number(row.amount),version:String(row.version)}
}
