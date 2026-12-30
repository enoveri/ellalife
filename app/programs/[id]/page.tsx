import {BookingButton} from "@/components/booking-button";import {getAdmin} from "@/lib/auth/admin";import type {Metadata} from "next"
import {Price} from "@/components/course-card"
import {ShareProgram} from "@/components/share-program"
import {art,pace,categories,programmeLinks} from "@/lib/course-design"
import {Clock3,BookOpen} from "lucide-react"
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
 let id:string
 try{id=uuid((await params).id)}catch{notFound()}
 const [p]=await db()`select title,description,design_version,price_ugx from ella.programs where id=${id}::uuid and published`
 if(!p)return {title:"Programme",robots:{index:false}}
 const {canonical,url,image}=programmeLinks(id,p.design_version)
 const title=p.title+" · "+(+p.price_ugx?"Join on Ella":"Join free on Ella"),description=String(p.description||"Explore this guided programme with Ella.").slice(0,185)
 return {title:p.title,description,alternates:{canonical},robots:{index:true,follow:true},openGraph:{title,description,url,type:"website",siteName:"Ella Life",images:[{url:image,secureUrl:image,width:1200,height:630,type:"image/jpeg",alt:title}]},twitter:{card:"summary_large_image",title,description,images:[image]}}
}
import {Preferences} from "@/components/course-preferences"
import {Activities} from "@/components/lesson-content"
import {LessonBook} from "@/components/lesson-book"
import {openThrough} from "@/lib/lesson-access"
import Link from "next/link"
import {auth} from "@/lib/auth/server"
import {withNext} from "@/lib/auth/next"
import {db,uuid,roomAccess,box,btn,date} from "@/lib/programs"
import {join,attend} from "../actions"
import {PaymentPanel} from "@/components/payment-panel"
import {ProgramChat} from "@/components/program-chat"
import {notFound} from "next/navigation"
import {AddToCalendar,JoinLink} from "@/components/add-to-calendar"
import {sessionEvent} from "@/lib/calendar"
import {FileText,Download,ExternalLink} from "lucide-react"

export const dynamic="force-dynamic"
const DAY=86400000

export default async function Program({params}:{params:Promise<{id:string}>}){
 let id:string
 try{id=uuid((await params).id)}catch{notFound()}
 const s=db(),{data}=await auth.getSession()
 const p=(await s`select * from ella.programs where id=${id}::uuid`)[0]
 if(!p)notFound()
 const u=data?.user,access=u?await roomAccess(u.id,id):false
 if(!p.published&&!access)notFound()
 const admin=!!(await getAdmin())

 if(!u||!access)return <section className="course-detail mx-auto max-w-4xl space-y-5 p-5 py-8">
  <div className="course-tile detail-tile"><div className="course-image"><img alt="" src={art(p)}/><span><BookOpen size={15}/>{categories[p.category]}</span></div><div className="course-copy"><div className="course-facts"><span><Clock3 size={16}/>{pace(p)}</span><Price amount={+p.price_ugx} detail/></div><h1>{p.title}</h1>{p.published&&<ShareProgram id={id} title={p.title} version={p.design_version}/>}</div></div>
  {p.description&&<p className="whitespace-pre-wrap leading-relaxed text-[#785c58]">{p.description}</p>}
  {u&&<Preferences key={id} id={id} user={u.id} letters={!!p.alert_rules?.letter1}/>}
  {u?Number(p.price_ugx)>0?<div className={box}><h2 className="font-display text-2xl">Enrol in this programme</h2><Price amount={+p.price_ugx} detail/><PaymentPanel kind="program" refId={id} userId={u.id} amount={Number(p.price_ugx)} label="Submit payment and enroll"/></div>:<form action={join}><input type="hidden" name="program" value={id}/><button className={btn}>Join for free</button></form>:<Link className={btn+" inline-block"} href={withNext("/auth","/programs/"+id)}>Sign in to join or continue</Link>}
 </section>

 const through=await openThrough(u.id,id)
 const [rows,sessions,resources,[mine]]=await Promise.all([
  // A day that isn't open yet gives only its number: no title, no lesson.
  s`with mine as (select l.*,r.answers,g.lesson_id is not null as done,(l.day<=${through}::int or g.lesson_id is not null or r.lesson_id is not null) as open
     from ella.program_lessons l left join ella.program_progress g on g.lesson_id=l.id and g.user_id=${u.id}::uuid left join ella.lesson_responses r on r.lesson_id=l.id and r.user_id=${u.id}::uuid
     where l.program_id=${id}::uuid and l.archived_at is null)
   select l.id,l.day,l.done,l.open,case when l.open then l.title end as title,case when l.open then l.body end as body,case when l.open then l.blocks end as blocks,case when l.open then m.title end as module_title,l.answers
   from mine l left join ella.program_modules m on m.id=l.module_id order by m.position nulls last,m.id,case when ${p.self_paced}::boolean then 1 else l.day end,l.position,l.title,l.id`,
  s`select s.*,a.recorded_at,a.verified from ella.program_sessions s left join ella.program_attendance a on a.session_id=s.id and a.user_id=${u.id}::uuid where s.program_id=${id}::uuid and s.cancelled_at is null order by starts_at`,
  s`select r.id,r.lesson_id,r.title,r.description,r.kind,r.file_name,r.external_url from ella.program_resources r left join ella.program_lessons l on l.id=r.lesson_id where r.program_id=${id}::uuid and r.archived_at is null and (r.lesson_id is null or l.archived_at is null) order by r.created_at`,
  s`select extract(epoch from (enrolled_at at time zone 'Africa/Kampala')::date)::bigint*1000 as joined from ella.program_enrollments where program_id=${id}::uuid and user_id=${u.id}::uuid`,
 ])
 const lessons=rows.filter(l=>l.open),locked=rows.filter(l=>!l.open),done=rows.filter(l=>l.done).length
 const resourceList=(list:typeof resources)=><div className="space-y-2">{list.map(r=><a key={r.id} href={"/api/program-resource/"+r.id} className="flex gap-3 items-center rounded-xl border border-[#E8BAB9] bg-white p-3"><FileText size={21} className="text-[#9D4455] shrink-0"/><div className="flex-1 min-w-0"><strong className="text-sm break-words">{r.title}</strong><p className="text-xs opacity-70">{r.kind}{r.description?" · "+r.description:""}</p></div>{r.external_url?<ExternalLink size={17}/>:<Download size={18}/>}</a>)}</div>

 // Kampala is three hours ahead of UTC all year, so its midnights sit three hours before UTC ones.
 const joined=Number(mine?.joined||0),today=Math.floor((Date.now()+3*3600000)/DAY)*DAY
 const day=locked.length?Math.min(...locked.map(l=>Number(l.day))):0,on=joined+day*DAY
 const next=day?{label:"Day "+day,when:on-today===DAY?"tomorrow":"on "+new Date(on).toLocaleDateString("en-GB",{timeZone:"UTC",weekday:"long",day:"numeric",month:"long"}),at:on-3*3600000}:null
 const pages=lessons.map((l,i)=>({id:String(l.id),label:p.self_paced?"Lesson "+(i+1):"Day "+l.day,title:String(l.title),module:String(l.module_title||""),intro:String(l.body||""),done:!!l.done,
  content:<><Activities blocks={l.blocks} answers={l.answers||{}} program={id} lesson={l.id}/>{resources.some(r=>r.lesson_id===l.id)&&<div className="lesson-extra space-y-2"><h3 className="text-sm font-semibold">For this lesson</h3>{resourceList(resources.filter(r=>r.lesson_id===l.id))}</div>}</>}))
 const general=resources.filter(r=>!r.lesson_id)

 return <section className="course-detail reading mx-auto max-w-4xl space-y-6 p-5 py-6">
  <header className="reading-top"><img alt="" src={art(p)}/><div className="min-w-0 flex-1"><h1>{p.title}</h1><p className="mt-1.5 text-[14px] text-[#785c58]">{rows.length>0&&done===rows.length?"Programme complete. Well done!":done+" of "+rows.length+(p.self_paced?" lessons":" days")+" complete"}</p><progress aria-label="Your progress" max={Math.max(rows.length,1)} value={done}/></div></header>
  {admin&&!p.self_paced&&rows.length>0&&<p className="text-[14px] text-[#785c58]">You see every day because you are an admin. Learners see one day at a time.</p>}
  {pages.length>0?<LessonBook program={id} pages={pages} start={(pages.find(x=>!x.done)||pages[pages.length-1]).id} next={next} waiting={locked.length} hint={today===joined&&!admin?"Your Day 1 is tomorrow, and you can read it today.":""}/>
   :<div className={box}><p>{next?<><strong>Your first page opens {next.when}.</strong> It will be here when you come back.</>:"Lessons will appear here when they are ready."}</p></div>}
  <BookingButton program={id} admin={admin}/>
  <div className={box}><h2 className="font-display text-2xl">Resource library</h2>{general.length?resourceList(general):<p className="text-sm opacity-70">Program-wide resources will appear here.</p>}</div>
  {sessions.length>0&&<><h2 className="font-display text-2xl">Scheduled engagements</h2>{sessions.map(m=><article key={m.id} className={box}><h3 className="font-semibold">{m.title}</h3><p className="text-sm">{date(m.starts_at)} – {date(m.ends_at)}</p><p className="text-sm">{m.venue}</p><JoinLink url={m.meeting_url} start={m.starts_at} end={m.ends_at} label="Join online session"/><AddToCalendar kind="session" id={String(m.id)} event={sessionEvent({...m,program_title:p.title} as Parameters<typeof sessionEvent>[0],false)}/>{m.recorded_at?<p className="text-sm">{m.verified?"Attendance verified":"Attendance recorded — pending verification"}</p>:new Date(m.starts_at).getTime()<=Date.now()?<form action={attend}><input type="hidden" name="program" value={id}/><input type="hidden" name="session" value={m.id}/><button className={btn}>Record attendance</button></form>:<p className="text-xs">Attendance opens when the session starts.</p>}</article>)}</>}
  <ProgramChat id={id}/>
  {(p.description||p.published)&&<details className="ui-card p-4"><summary className="cursor-pointer font-semibold">About this programme</summary><div className="mt-3 space-y-4">{p.description&&<p className="whitespace-pre-wrap leading-relaxed text-[#785c58]">{p.description}</p>}{p.published&&<ShareProgram id={id} title={p.title} version={p.design_version}/>}</div></details>}
  <Preferences key={id} id={id} user={u.id} letters={!!p.alert_rules?.letter1}/>
 </section>
}
