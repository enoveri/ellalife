import {NextRequest,NextResponse} from "next/server";
import {getAccountEntry} from "@/lib/auth/entry";
import {ics,loadAppointment,loadSession} from "@/lib/calendar";
export const dynamic="force-dynamic";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** One event as an .ics file, for Apple Calendar, Outlook and anything else that opens them. */
export async function GET(req:NextRequest){
  const entry=await getAccountEntry().catch(()=>null);
  if(!entry)return NextResponse.redirect(new URL("/auth",req.url),303);
  const kind=req.nextUrl.searchParams.get("kind"),id=req.nextUrl.searchParams.get("id")||"";
  if(!UUID.test(id)||(kind!=="session"&&kind!=="appointment"))return new NextResponse("Not found",{status:404});
  const admin=entry.admin&&entry.adminReady,uid=String(entry.user.id);
  const event=kind==="session"?await loadSession(id,uid,admin):await loadAppointment(id,uid,admin);
  if(!event)return new NextResponse("Not found",{status:404});
  return new NextResponse(ics([event],{alarm:true}),{headers:{
    "Content-Type":"text/calendar; charset=utf-8",
    "Content-Disposition":`attachment; filename="ella-${kind}.ics"`,
    "Cache-Control":"private, no-store",
  }});
}
