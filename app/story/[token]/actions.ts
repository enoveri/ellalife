"use server";
import {db,field} from "@/lib/programs";
import {deliverNotifications} from "@/lib/notification-deliver";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";

const GROUP_LIMIT=100;

/** A story sent through a link from Ella. No account needed; it waits for Ella's approval. */
export async function submitInviteStory(f:FormData){
  const token=String(f.get("token")||"");
  if(!/^[A-Za-z0-9_-]{22,64}$/.test(token))redirect("/");
  const back="/story/"+token;
  if(String(f.get("website")||""))redirect(back+"?sent=1"); // filled only by bots
  const name=field(f,"name",60),context=field(f,"context",80),quote=field(f,"quote",600);
  if(!name||quote.length<10||f.get("consent")!=="yes")redirect(back+"?error=invalid");
  const s=db();
  // Claim one use atomically: a personal link works once, a group link up to GROUP_LIMIT times.
  const inv=await s`update ella.story_invites set uses=uses+1 where token=${token} and revoked_at is null and expires_at>now() and (case when single_use then uses=0 else uses<${GROUP_LIMIT} end) returning id`;
  if(!inv.length)redirect(back);
  await s`insert into ella.testimonials(name,context,quote,consent_at,invite_id) values(${name},${context},${quote},now(),${inv[0].id}::uuid)`;
  const rows=await s`insert into ella.community_notifications(user_id,title,body,action_path) select a.user_id,'New story to review',${name+" shared a story through your link. Review it before it goes live."},'/studio/website/stories' from ella.consultation_admin_recipients() a returning id`;
  try{await deliverNotifications(rows.map(r=>String(r.id)),"New story to review")}catch{}
  revalidatePath("/studio","layout");redirect(back+"?sent=1");}
