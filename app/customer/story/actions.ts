"use server";
import {member,db,field} from "@/lib/programs";
import {deliverNotifications} from "@/lib/notification-deliver";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";

/** A member shares how Ella helped. It waits for Ella's approval before appearing anywhere. */
export async function submitStory(f:FormData){const u=await member();
  const name=field(f,"name",60),context=field(f,"context",80),quote=field(f,"quote",600);
  if(!name||quote.length<10||f.get("consent")!=="yes")redirect("/customer/story?error=invalid");
  const s=db();
  const recent=await s`select count(*)::int as n from ella.testimonials where user_id=${u.id}::uuid and created_at>now()-interval '1 day'`;
  if(Number(recent[0]?.n)>=3)redirect("/customer/story?error=limit");
  await s`insert into ella.testimonials(user_id,name,context,quote,consent_at) values(${u.id}::uuid,${name},${context},${quote},now())`;
  const rows=await s`insert into ella.community_notifications(user_id,title,body,action_path) select a.user_id,'New member story',${name+" shared a story for the website. Review it before it goes live."},'/studio/website/stories' from ella.consultation_admin_recipients() a where a.user_id<>${u.id}::uuid returning id`;
  try{await deliverNotifications(rows.map(r=>String(r.id)),"New member story")}catch{}
  revalidatePath("/studio","layout");redirect("/customer/story?sent=1");}
