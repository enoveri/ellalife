import {CalendarSync} from "lucide-react";
import {db} from "@/lib/programs";
import {SITE,feedPath} from "@/lib/calendar";
import {resetCalendarFeed,stopCalendarFeed} from "@/app/calendar/actions";
import {CopyField} from "@/components/copy-field";

const chip="inline-flex min-h-10 items-center rounded-xl border border-[#E8BAB9] bg-white px-3 py-2 text-sm font-medium text-[#9D4455]";

/** Lets a person subscribe their own calendar app to everything they have booked in Ella. */
export async function CalendarFeed({userId,admin}:{userId:string;admin:boolean}){
  const row=(await db()`select token,last_used_at from ella.calendar_feeds where user_id=${userId}::uuid`)[0];
  const what=admin?"every program session, plus the consultations assigned to you":"your program sessions and consultation appointments";
  return <div id="calendar" className="rounded-2xl border border-[#E8BAB9] bg-white/75 p-4 space-y-3 scroll-mt-24">
    <h2 className="flex items-center gap-2 font-display text-2xl"><CalendarSync size={20} className="text-[#9D4455]" aria-hidden/> Sync with my calendar</h2>
    {!row?<>
      <p className="text-sm text-[#785c58]">Show {what} in Google Calendar, Apple Calendar or Outlook. New times, changes and cancellations update on their own.</p>
      <form action={resetCalendarFeed}><button className="rounded-xl bg-[#9D4455] px-4 py-3 text-sm font-semibold text-white">Turn on calendar sync</button></form>
    </>:<FeedLinks token={String(row.token)} used={!!row.last_used_at} what={what}/>}
  </div>;
}

function FeedLinks({token,used,what}:{token:string;used:boolean;what:string}){
  const https=SITE+feedPath(token),webcal=https.replace(/^https:/,"webcal:");
  const google="https://calendar.google.com/calendar/render?cid="+encodeURIComponent(webcal);
  return <>
    <p className="text-sm text-[#785c58]">Subscribe once and {what} appear in your calendar app.</p>
    <div className="flex flex-wrap gap-2">
      <a className={chip} href={google} target="_blank" rel="noopener noreferrer">Add to Google Calendar</a>
      <a className={chip} href={webcal}>Apple Calendar / Outlook</a>
    </div>
    <CopyField value={https} label="Private calendar address"/>
    <p className="text-xs text-[#785c58]">This address is private: anyone who has it can see these times and meeting links. Google Calendar can take several hours to pick up changes; Apple Calendar and Outlook update within the hour.{used?" Your calendar app is connected.":""}</p>
    <div className="flex flex-wrap gap-3 text-sm">
      <form action={resetCalendarFeed}><button className="underline text-[#9D4455]">Reset address</button></form>
      <form action={stopCalendarFeed}><button className="underline text-[#785c58]">Turn off</button></form>
    </div>
  </>;
}
