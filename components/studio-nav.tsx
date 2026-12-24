"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useRef} from "react";
import {Mail,Target,Tags,CalendarDays,LayoutDashboard,Users,BookOpen,MessagesSquare,Wallet,ShoppingBag,Store,Globe,ShieldCheck,MessageCircle,Bell,ArrowUpRight,UserRound} from "lucide-react";

type Counts={unread:number;requests:number;payments:number;stories:number};

/** Studio top bar: title, quick icons, and a scrollable row of sections with the current one highlighted. */
export function StudioNav({counts}:{counts:Counts}){
  const path=usePathname(),row=useRef<HTMLDivElement>(null);
  const items=[
    {href:"/studio",label:"Overview",exact:true},
    {href:"/studio/clients",label:"Clients"},
    {href:"/studio/programs",label:"Programs"},
    {href:"/studio/pricing",label:"Pricing"},
    {href:"/studio/calendar",label:"Calendar"},
    {href:"/studio/consultations",label:"Consultations",n:counts.requests},
    {href:"/studio/accountability",label:"Accountability"},
    {href:"/studio/payments",label:"Payments",n:counts.payments},
    {href:"/studio/orders",label:"Orders"},
    {href:"/studio/shop",label:"Shop"},
    {href:"/studio/website",label:"Website",n:counts.stories},
    {href:"/studio/sequences",label:"Email sequences"},
    {href:"/studio/notifications",label:"Notifications",n:counts.unread},
    {href:"/studio/users",label:"Users & admins"},
    {href:"/chats",label:"Chats"},
  ];
  const on=(i:{href:string;exact?:boolean})=>i.exact?path===i.href:path.startsWith(i.href);
  // Keep the current section in view on small screens.
  useEffect(()=>{row.current?.querySelector<HTMLElement>("[aria-current=page]")?.scrollIntoView({inline:"center",block:"nearest"})},[path]);
  return <header className="studio-bar">
    <div className="studio-bar-top">
      <Link href="/studio" className="studio-brand" aria-label="Ella Studio"><img src="/brand/ella-logo.svg" width={96} height={50} alt="Ella"/><span className="ui-eyebrow">Studio</span></Link>
      <div className="flex items-center gap-1">
        <Link href="/studio/notifications" className="native-icon" aria-label={counts.unread?`Notifications, ${counts.unread} unread`:"Notifications"}><Bell size={20} strokeWidth={1.9}/>{counts.unread>0&&<span className="native-dot" aria-hidden/>}</Link>
        <Link href="/studio/profile" className="native-icon" aria-label="My profile"><UserRound size={20} strokeWidth={1.9}/></Link>
        <Link href="/" aria-label="View Ella" className="ui-chip !min-h-9 !px-3 !text-xs"><span>View Ella</span> <ArrowUpRight size={14}/></Link>
      </div>
    </div>
    <div ref={row} className="studio-tabs" role="navigation" aria-label="Studio sections">
      {items.map((i,index)=>{const Icon=[LayoutDashboard,Users,BookOpen,Tags,CalendarDays,MessagesSquare,Target,Wallet,ShoppingBag,Store,Globe,Mail,Bell,ShieldCheck,MessageCircle][index];return <Link key={i.href} href={i.href} aria-current={on(i)?"page":undefined} className="studio-tab"><Icon size={17}/>{i.label}{i.n?<span className="studio-tab-n">{i.n}</span>:null}</Link>})}
    </div>
  </header>;
}




