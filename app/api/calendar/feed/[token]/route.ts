import {NextResponse} from "next/server";
import {db} from "@/lib/programs";
import {feedEvents,ics} from "@/lib/calendar";
export const dynamic="force-dynamic";

/**
 * A person's calendar subscription. Calendar apps fetch it without cookies, so
 * the long random token in the address is the credential; it can be reset or
 * turned off from the profile page.
 */
export async function GET(_req:Request,{params}:{params:Promise<{token:string}>}){
  const token=(await params).token.replace(/\.ics$/i,"");
  if(!/^[A-Za-z0-9_-]{40,100}$/.test(token))return new NextResponse("Not found",{status:404});
  const s=db();
  const row=(await s`with f as(update ella.calendar_feeds set last_used_at=now() where token=${token} returning user_id)
    select f.user_id,e.is_admin and e.admin_ready as admin,e.blocked from f cross join lateral ella.account_entry(f.user_id) e`)[0];
  if(!row||row.blocked)return new NextResponse("Not found",{status:404});
  const admin=!!row.admin,events=await feedEvents(String(row.user_id),admin);
  return new NextResponse(ics(events,{name:admin?"Ella Studio":"Ella"}),{headers:{
    "Content-Type":"text/calendar; charset=utf-8",
    "Content-Disposition":'inline; filename="ella.ics"',
    "Cache-Control":"private, max-age=300",
    "X-Robots-Tag":"noindex",
  }});
}
