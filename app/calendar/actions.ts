"use server";
import {randomBytes} from "node:crypto";
import {revalidatePath} from "next/cache";
import {redirect} from "next/navigation";
import {getAccountEntry} from "@/lib/auth/entry";
import {db} from "@/lib/programs";

async function who(){const e=await getAccountEntry();if(!e)redirect("/auth");return e;}
function refresh(){revalidatePath("/customer/profile");revalidatePath("/studio/profile");}

/** Creates the private feed address, or replaces it (the old one stops working). */
export async function resetCalendarFeed(){
  const e=await who(),token=randomBytes(32).toString("base64url");
  await db()`insert into ella.calendar_feeds(user_id,token) values(${e.user.id}::uuid,${token}) on conflict(user_id) do update set token=excluded.token,created_at=now(),last_used_at=null`;
  refresh();
}

export async function stopCalendarFeed(){
  const e=await who();
  await db()`delete from ella.calendar_feeds where user_id=${e.user.id}::uuid`;
  refresh();
}

/** A coach's standing meeting room, used to pre-fill new appointments and sessions. */
export async function saveMeetingLink(f:FormData){
  const e=await who();if(!e.admin||!e.adminReady)redirect("/customer");
  const raw=String(f.get("meeting_url")||"").trim();let url:string|null=null;
  if(raw){const u=URL.canParse(raw)?new URL(raw):null;if(!u||u.protocol!=="https:"||u.username||u.password||u.href.length>1000)redirect("/studio/profile?error=link#meeting-link");url=u.href;}
  await db()`update ella.profiles set meeting_url=${url} where user_id=${e.user.id}::uuid`;
  refresh();redirect("/studio/profile?saved=link#meeting-link");
}
