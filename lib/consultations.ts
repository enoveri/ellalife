import "server-only";import {getAccountEntry} from "@/lib/auth/entry";import {db} from "@/lib/programs";import {redirect} from "next/navigation";import {deliverNotifications} from "@/lib/notification-deliver";
export const categories=["Career & business","Discipline & habits","Personal growth","Wellness","Organization & planning","Relationships","Other"];export const formats=["Written guidance","Online consultation","Physical consultation","Flexible"];export const statuses=["Submitted","In review","Action plan","Follow-up","Closed"];export const cbox="ui-card p-4 space-y-3";export const cin="ui-input";export const primary="ui-btn";export const secondary="ui-btn-secondary";
export async function customer(){const e=await getAccountEntry();if(!e)redirect("/auth");if(e.admin||e.company||!e.customerReady)redirect(e.nextPath);return e.user;}
export async function sendConsultationEmails(rows:{id?:string}[],subject:string){try{await deliverNotifications(rows.map(r=>String(r.id)),subject)}catch{}}
export async function notice(cid:string,actor:string,to:"admins"|"member",title:string){const s=db(),path=to==="admins"?"/studio/consultations/"+cid:"/customer/consultations/"+cid;const rows=to==="admins"?await s`insert into ella.community_notifications(user_id,title,body,action_path) select a.user_id,${title},'Open the private consultation workspace to view this update.',${path} from ella.consultation_admin_recipients() a where a.user_id<>${actor}::uuid returning id`:await s`insert into ella.community_notifications(user_id,title,body,action_path) select user_id,${title},'Open your private consultation to view the update.',${path} from ella.goal_consultations where id=${cid}::uuid and user_id<>${actor}::uuid returning id`;await sendConsultationEmails(rows,title);}
export const localInput=(x:unknown)=>new Date(new Date(String(x)).valueOf()+3*3600000).toISOString().slice(0,16);
export function safeDay(x:string){if(!x)return null;if(!/^\d{4}-\d{2}-\d{2}$/.test(x))throw Error("Invalid date");const d=new Date(x+"T00:00:00Z");if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==x)throw Error("Invalid date");return x;}
export function safeLink(x:string){if(!x)return null;const u=new URL(x);if(u.protocol!=="https:"||u.username||u.password)throw Error("Use a secure HTTPS link");return u.href;}

export async function consultationPrice(){
 const [row]=await db()`select amount,version from ella.consultation_pricing where id`
 return {amount:Number(row.amount),version:String(row.version)}
}
