import {CalendarPlus} from "lucide-react";
import {googleLink,type CalEvent} from "@/lib/calendar";

const chip="inline-flex min-h-10 items-center rounded-xl border border-[#E8BAB9] bg-white px-3 py-2 text-sm font-medium text-[#9D4455]";

/** "Add to calendar" for one appointment or session: Google, or an .ics file for Apple and Outlook. */
export function AddToCalendar({kind,id,event}:{kind:"session"|"appointment";id:string;event:CalEvent}){
  if(event.status==="CANCELLED"||event.end.valueOf()<Date.now())return null;
  return <details className="text-sm">
    <summary className="inline-flex cursor-pointer items-center gap-1.5 text-[#9D4455] font-medium"><CalendarPlus size={15} aria-hidden/> Add to calendar</summary>
    <div className="mt-2 flex flex-wrap gap-2">
      <a className={chip} href={googleLink(event)} target="_blank" rel="noopener noreferrer">Google Calendar</a>
      <a className={chip} href={`/api/calendar/event?kind=${kind}&id=${id}`}>Apple / Outlook (.ics)</a>
    </div>
  </details>;
}

/** The online link, which becomes a prominent "Join now" button from 15 minutes before the start. */
export function JoinLink({url,start,end,label}:{url:unknown;start:unknown;end:unknown;label:string}){
  const href=typeof url==="string"&&/^https:\/\//i.test(url)?url:null;if(!href)return null;
  const now=Date.now(),from=new Date(String(start)).valueOf()-15*60000,to=new Date(String(end)).valueOf();
  if(now>=from&&now<=to)return <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#9D4455] px-4 py-3 text-sm font-semibold text-white">Join now</a>;
  if(now>to)return null;
  return <a href={href} target="_blank" rel="noopener noreferrer" className="block underline text-sm text-[#9D4455]">{label}</a>;
}
