import Link from "next/link";
import {requireAdmin} from "@/lib/auth/admin";
import {db} from "@/lib/programs";
import {Wallet,MessageCircle,HeartPulse,ShoppingBag,UsersRound,BookOpen,UserCog,Store,ChevronRight,CalendarDays,Bell} from "lucide-react";
export const dynamic="force-dynamic";

const eat=(x:unknown,o:Intl.DateTimeFormatOptions)=>new Date(String(x)).toLocaleString("en-GB",{timeZone:"Africa/Kampala",...o});

/** Studio home: what needs the coach's attention right now. */
export default async function StudioHome(){
  const u=await requireAdmin(),s=db();
  const [me,stats,agenda,orders]=await Promise.all([
    s`select display_name from ella.profiles where user_id=${u.id}::uuid`,
    s`select (select count(*)::int from ella.payments where status='Submitted') as payments,
      (select count(*)::int from ella.goal_consultations where status='Submitted') as requests,
      (select count(*)::int from ella.goal_consultations where status<>'Closed') as open_consults,
      (select count(distinct e.user_id)::int from ella.program_enrollments e) as members,
      (select count(*)::int from (select c.user_id from ella.daily_checkins c where c.day>=(now() at time zone 'Africa/Kampala')::date-14 group by c.user_id having min(c.mood)<=2) x) as low_mood,
      (select count(*)::int from ella.orders o where o.status not in ('Delivered','Cancelled') or (o.status='Delivered' and o.payment_status='Pending') or (o.status='Cancelled' and o.payment_status<>'Refunded' and exists(select 1 from ella.payments x where x.kind='order' and x.ref_id=o.id and x.status<>'Rejected'))) as open_orders`,
    s`select * from (select 'session' as kind,s.id,s.title,p.title as sub,s.starts_at,s.program_id as ref from ella.program_sessions s join ella.programs p on p.id=s.program_id where s.cancelled_at is null and s.ends_at>now() and s.starts_at<now()+interval '7 days'
      union all select 'appointment',a.id,'Consultation · '||coalesce(pr.display_name,'Member'),c.goal_title,a.starts_at,a.consultation_id from ella.consultation_appointments a join ella.goal_consultations c on c.id=a.consultation_id left join ella.profiles pr on pr.user_id=c.user_id
      where a.status in ('Confirmed','Proposed') and a.ends_at>now() and a.starts_at<now()+interval '7 days') x order by starts_at limit 6`,
    s`select o.id,o.status,o.payment_status,(o.subtotal+o.delivery_fee)::text as subtotal,p.display_name from ella.orders o left join ella.profiles p on p.user_id=o.user_id order by o.created_at desc limit 5`,
  ]);
  const st=stats[0],name=String(me[0]?.display_name||u.name||"").split(" ")[0];
  const hour=Number(eat(new Date(),{hour:"2-digit",hour12:false})),greet=hour<12?"Good morning":hour<17?"Good afternoon":"Good evening";
  const attention=[
    {n:st.payments,label:"Payments to confirm",href:"/studio/payments",Icon:Wallet},
    {n:st.requests,label:"New consultation requests",href:"/studio/consultations",Icon:MessageCircle},
    {n:st.low_mood,label:"Clients with a low mood lately",href:"/studio/clients",Icon:HeartPulse},
    {n:st.open_orders,label:"Orders to handle",href:"/studio/orders",Icon:ShoppingBag},
  ];
  const waiting=attention.reduce((a,x)=>a+Number(x.n),0);
  return <section className="mx-auto max-w-5xl space-y-6 px-4 py-6 md:px-8">
    <header><p className="ui-eyebrow">{eat(new Date(),{weekday:"long",day:"numeric",month:"long"})}</p><h1 className="mt-2 font-display text-[34px] leading-[1.05]">{greet}{name?<>, <em className="text-[#9D4455]">{name}.</em></>:"."}</h1><p className="mt-1.5 text-[15px] text-[#785c58]">{waiting?`${waiting} ${waiting===1?"thing needs":"things need"} your attention.`:"Everything is up to date."}</p></header>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{attention.map(({n,label,href,Icon})=><Link key={label} href={href} className={"studio-stat pressable"+(Number(n)?" is-hot":"")}><span className="ui-icon"><Icon size={19}/></span><strong className="font-display text-[34px] leading-none tabular-nums">{n}</strong><span className="text-[13px] leading-tight text-[#785c58]">{label}</span></Link>)}</div>
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-2"><h2 className="dash-list-title">This week</h2><div className="ui-list">{agenda.length?agenda.map(a=><Link key={a.kind+a.id} href={a.kind==="session"?"/studio/programs/"+a.ref:"/studio/consultations/"+a.ref} className="ui-row"><span className="dash-date"><small>{eat(a.starts_at,{month:"short"})}</small><strong>{eat(a.starts_at,{day:"numeric"})}</strong></span><span className="min-w-0 flex-1"><strong className="block truncate text-[15px] font-semibold">{a.title}</strong><small className="block truncate text-[13px] text-[#785c58]">{eat(a.starts_at,{weekday:"short",hour:"2-digit",minute:"2-digit"})} · {a.sub}</small></span><ChevronRight size={17} className="text-[#A08A85]"/></Link>):<div className="ui-row text-[14px] text-[#785c58]"><span className="ui-icon"><CalendarDays size={19}/></span>No sessions or appointments in the next 7 days.</div>}</div></div>
      <div className="space-y-2"><h2 className="dash-list-title">Recent orders</h2><div className="ui-list">{orders.length?orders.map(o=><Link key={o.id} href={"/studio/orders/"+o.id} className="ui-row"><span className="ui-icon"><ShoppingBag size={19}/></span><span className="min-w-0 flex-1"><strong className="block truncate text-[15px] font-semibold">{o.display_name||"Member"}</strong><small className="block text-[13px] text-[#785c58]">#{String(o.id).slice(0,8).toUpperCase()} · {o.status}{o.payment_status==="Pending"?" · awaiting payment":""}</small></span><strong className="text-[14px] tabular-nums">UGX {Number(o.subtotal).toLocaleString("en-US")}</strong></Link>):<div className="ui-row text-[14px] text-[#785c58]"><span className="ui-icon"><ShoppingBag size={19}/></span>No orders yet.</div>}</div></div>
    </div>
    <div className="space-y-2"><h2 className="dash-list-title">Manage</h2><div className="ui-list md:grid md:grid-cols-2">{[
      {href:"/studio/clients",label:"Clients",sub:`${st.members} enrolled members`,Icon:UsersRound},
      {href:"/studio/programs",label:"Programs",sub:"Lessons, sessions and resources",Icon:BookOpen},
      {href:"/studio/consultations",label:"Consultations",sub:`${st.open_consults} open`,Icon:MessageCircle},
      {href:"/studio/notifications",label:"Notifications",sub:"Your alerts",Icon:Bell},
      {href:"/studio/users",label:"Users & admins",sub:"Accounts and access",Icon:UserCog},
      {href:"/studio/workspace",label:"Store workspace (demo)",sub:"Product, event and newsletter drafts",Icon:Store},
    ].map(({href,label,sub,Icon})=><Link key={href} href={href} className="ui-row"><span className="ui-icon"><Icon size={19}/></span><span className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold">{label}</strong><small className="block text-[13px] text-[#785c58]">{sub}</small></span><ChevronRight size={17} className="text-[#A08A85]"/></Link>)}</div></div>
  </section>;
}
