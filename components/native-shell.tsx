"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useEffect,useRef,useState} from "react";
import {Home,ShoppingBag,BookOpen,MessageCircle,UserRound,ChevronLeft,Menu,Bell,CalendarDays,NotebookPen,Download,LayoutDashboard,ChevronRight,Newspaper,Quote,Heart,Mail} from "lucide-react";
import {BagLink} from "@/components/bag-link";
import {Sheet} from "@/components/sheet";

const tabs=[{label:"Home",url:"/",Icon:Home},{label:"Shop",url:"/shop",Icon:ShoppingBag},{label:"Programs",url:"/programs",Icon:BookOpen},{label:"Chats",url:"/chats",Icon:MessageCircle},{label:"My space",url:"/account",Icon:UserRound}];
const more=[
  {label:"About Ella",hint:"What we believe and how it works",url:"/about",Icon:Heart},
  {label:"Contact us",hint:"Ask a question or get help",url:"/contact",Icon:Mail},
  {label:"My journal",hint:"Private reflections",url:"/customer/journal",Icon:NotebookPen},
  {label:"Experiences",hint:"Workshops and vision sessions",url:"/experiences",Icon:CalendarDays},
  {label:"The Ella edit",hint:"Articles and inspiration from Ella",url:"/blog",Icon:Newspaper},
  {label:"Share your story",hint:"Tell others how Ella helped you",url:"/customer/story",Icon:Quote},
  {label:"Shopping bag",hint:"Your selected products",url:"/bag",Icon:ShoppingBag},
  {label:"Install Ella",hint:"Add Ella to your home screen",url:"/install",Icon:Download},
  {label:"Ella Studio",hint:"Coach workspace",url:"/studio",Icon:LayoutDashboard},
];

/** A light tick on Android when tapping app chrome; iOS ignores it. */
const tick=()=>{try{navigator.vibrate?.(6)}catch{}};

/** Where the header back button goes: the screen "above" this one, like a native app. Null = use history. */
function parentOf(path:string):string|null{
  if(path==="/bag")return "/shop";
  if(path==="/checkout")return "/bag";
  if(/^\/(customer|programs|shop)\/.+/.test(path))return path.replace(/\/[^/]+$/,"");
  return null;
}
type Me={signedIn:boolean;name?:string;photo?:string|null;initial?:string;color?:string;unread?:number};
/** The member's photo, or a Google-style letter avatar. */
function Avatar({me,on}:{me:Me;on:boolean}){const [broken,setBroken]=useState(false);return <span className={"tab-avatar"+(on?" is-on":"")} aria-hidden>{me.photo&&!broken?<img src={me.photo} alt="" referrerPolicy="no-referrer" onError={()=>setBroken(true)}/>:<span style={{background:me.color}}>{me.initial}</span>}</span>}
export function NativeShell({children}:{children:React.ReactNode}){
  const path=usePathname(),router=useRouter(),[open,setOpen]=useState(false),[scrolled,setScrolled]=useState(false),[me,setMe]=useState<Me|null>(null);const unread=me?.unread||0;
  const auth=path==="/auth"||path.startsWith("/auth/"),studio=path.startsWith("/studio"),customer=path.startsWith("/customer");
  const detail=path.startsWith("/programs/")||path.startsWith("/shop/")||path==="/bag"||path==="/checkout"||path==="/ask"||path==="/install"||path==="/notifications"||path==="/terms"||path==="/privacy"||/^\/customer\/.+/.test(path);
  const active=(url:string)=>url==="/"?path==="/":url==="/account"?path.startsWith("/account")||customer:path.startsWith(url);
  const current=tabs.findIndex(t=>active(t.url));
  const title=path.startsWith("/programs/")?"Program":path.startsWith("/shop/")?"Details":path==="/ask"?"Ask Ella":path==="/bag"?"Your bag":path==="/checkout"?"Checkout":path==="/install"?"Install Ella":path==="/notifications"?"Notifications":path.startsWith("/community")?"Community":path.startsWith("/customer/journal")?"Journal":path.startsWith("/customer/checkins")?"Check-ins":path.startsWith("/customer/consultations")?"Consultations":path==="/customer/orders"?"My orders":path.startsWith("/customer/orders")?"Order":path.startsWith("/customer/profile")?"Profile":customer?"My space":path.startsWith("/blog")?"The Ella edit":path.startsWith("/story/")?"Share your story":path==="/about"?"About Ella":path==="/contact"?"Contact":path==="/letters"?"Letters from Ella":path==="/terms"?"Terms":path==="/privacy"?"Privacy":tabs[current]?.label||"Ella";

  useEffect(()=>{setOpen(false)},[path]);
  useEffect(()=>{const on=()=>setScrolled(window.scrollY>4);on();window.addEventListener("scroll",on,{passive:true});return()=>window.removeEventListener("scroll",on)},[path]);
  // Refresh data when the app comes back to the foreground, like a native app.
  useEffect(()=>{if(auth)return;const on=()=>{if(document.visibilityState==="visible")router.refresh();};document.addEventListener("visibilitychange",on);return()=>document.removeEventListener("visibilitychange",on)},[auth,router]);
  // Unread notification dot.
  // Who is signed in: photo for the My space tab and the unread dot.
  useEffect(()=>{if(auth||studio)return;let live=true;fetch("/api/me",{cache:"no-store"}).then(r=>r.ok?r.json():null).then((d:Me|null)=>{if(live&&d)setMe(d)}).catch(()=>{});return()=>{live=false}},[path,auth,studio]);
  // The installed app opens on My space for signed-in members (once per launch).
  useEffect(()=>{try{if(sessionStorage.getItem("ella-launched"))return;sessionStorage.setItem("ella-launched","1");const standalone=matchMedia("(display-mode: standalone)").matches||(navigator as Navigator&{standalone?:boolean}).standalone;if(standalone&&location.pathname==="/"&&!location.search)fetch("/api/me",{cache:"no-store"}).then(r=>r.json()).then((d:Me)=>{if(d.signedIn&&location.pathname==="/")router.replace("/account")}).catch(()=>{})}catch{}},[router]);
  usePullToRefresh(!auth&&!studio,()=>router.refresh());

  if(auth)return <main className="native-auth" data-photo="" id="ella-main">{children}</main>;
  if(studio)return <main className="native-studio" id="ella-main">{children}</main>;

  const onTab=(url:string,i:number)=>(e:React.MouseEvent)=>{tick();if(i===current&&path===url){e.preventDefault();window.scrollTo({top:0,behavior:"smooth"});}};
  return <div className="native-app" data-public={/^\/($|about|blog|programs|shop|letters|install|story|terms|privacy|contact)/.test(path)||undefined}>
    <a href="#ella-main" className="sr-only focus:not-sr-only">Skip to content</a>
    <header className="native-header" data-scrolled={scrolled||undefined}>
      <div className="native-header-inner">
        {detail
          ?<button aria-label="Go back" className="native-icon native-back" onClick={()=>{tick();const up=parentOf(path);if(up)router.push(up);else if(history.length>1)router.back();else router.push("/")}}><ChevronLeft size={26} strokeWidth={2.1}/></button>
          :<button aria-label="Open menu" className="native-icon" onClick={()=>{tick();setOpen(true)}}><Menu size={22} strokeWidth={1.9}/></button>}
        {path==="/"
          ?<Link href="/" aria-label="Ella home" className="native-logo-link"><img src="/brand/ella-logo.svg" alt="Ella Life" className="native-logo"/></Link>
          :<h1 className="native-title">{title}</h1>}
        <Link className="pc-brand" href="/"><img src="/brand/ella-logo.svg" alt="Ella Life"/></Link><div className="native-actions">
          <Link className="native-icon" href="/notifications" aria-label={unread?`Notifications, ${unread} unread`:"Notifications"}><Bell size={21} strokeWidth={1.9}/>{unread>0&&<span className="native-dot" aria-hidden/>}</Link>
          <BagLink/>
        </div>
      </div>
      <nav className="native-desktop-nav" aria-label="Main navigation">{[tabs[0],{label:"About",url:"/about",Icon:Heart},...tabs.slice(1)].map(({url,label,Icon})=><Link key={url} aria-current={active(url)?"page":undefined} href={url}><Icon size={17}/>{label}</Link>)}<Link href="/customer/journal" aria-current={path.startsWith("/customer/journal")?"page":undefined}><NotebookPen size={17}/>Journal</Link><Link href="/blog" aria-current={path.startsWith("/blog")?"page":undefined}><Newspaper size={17}/>Blog</Link><Link href="/contact" aria-current={path==="/contact"?"page":undefined}><Mail size={17}/>Contact</Link></nav>
    </header>
    <div className="native-ptr" aria-hidden><span/></div>
    {(path==="/"||path==="/about"||path==="/contact")&&<nav className="home-about" aria-label="Home, About and Contact">{[["/","Home"],["/about","About"],["/contact","Contact"]].map(([url,label])=><Link key={url} href={url} aria-current={path===url?"page":undefined}>{label}</Link>)}</nav>}
    <main id="ella-main" className="native-content" key={path}>{children}</main>
    {path!=="/checkout"&&<nav className="native-tabbar" aria-label="Main navigation" style={{"--tab":current} as React.CSSProperties} data-none={current<0||undefined}>
      <span className="native-tab-indicator" aria-hidden/>
      {tabs.map(({label,url,Icon},i)=>{const on=i===current;return <Link key={url} href={url} onClick={onTab(url,i)} aria-current={on?"page":undefined} className={"native-tab"+(on?" selected":"")}>{url==="/account"&&me?.signedIn?<Avatar me={me} on={on}/>:<Icon size={22} strokeWidth={on?2.2:1.7}/>}<small>{label}</small></Link>})}
    </nav>}
    <Sheet open={open} onClose={()=>setOpen(false)} title="Your Ella space">
      <div className="ui-list">{more.map(({label,hint,url,Icon})=><Link key={url} href={url} onClick={()=>setOpen(false)} className="ui-row"><span className="ui-icon"><Icon size={20}/></span><span className="min-w-0 flex-1"><strong className="block text-[15px] font-semibold">{label}</strong><small className="text-[13px] text-[#785c58]">{hint}</small></span><ChevronRight size={17} className="text-[#A08A85]"/></Link>)}</div>
    </Sheet>
  </div>;
}

/**
 * Pull down from the top of a page to refresh, as in native apps. Only for
 * touch screens, only when the page is scrolled to the very top, and only for
 * a mostly vertical pull that starts outside inputs and horizontal scrollers.
 */
function usePullToRefresh(enabled:boolean,refresh:()=>void){
  const busy=useRef(false),cb=useRef(refresh);cb.current=refresh;
  useEffect(()=>{
    if(!enabled||!("ontouchstart" in window))return;
    const root=document.documentElement;let y0=0,x0=0,pull=0,armed=false;
    const set=(v:number)=>root.style.setProperty("--ptr",String(v));
    const start=(e:TouchEvent)=>{const t=e.target as HTMLElement;armed=window.scrollY<=0&&!busy.current&&!t.closest("input,textarea,select,[contenteditable],dialog,.overflow-x-auto,[data-no-ptr]");if(!armed)return;y0=e.touches[0].clientY;x0=e.touches[0].clientX;pull=0;};
    const move=(e:TouchEvent)=>{if(!armed)return;const dy=e.touches[0].clientY-y0,dx=Math.abs(e.touches[0].clientX-x0);if(dy<=0||dx>dy){if(pull)set(0);pull=0;return;}pull=Math.min(110,dy*.5);set(pull);root.dataset.ptr=pull>=64?"ready":"pull";};
    const end=()=>{if(!armed)return;armed=false;if(pull>=64){busy.current=true;root.dataset.ptr="busy";set(56);tick();cb.current();setTimeout(()=>{busy.current=false;delete root.dataset.ptr;set(0)},900);}else{delete root.dataset.ptr;set(0);}pull=0;};
    window.addEventListener("touchstart",start,{passive:true});window.addEventListener("touchmove",move,{passive:true});window.addEventListener("touchend",end);window.addEventListener("touchcancel",end);
    return()=>{window.removeEventListener("touchstart",start);window.removeEventListener("touchmove",move);window.removeEventListener("touchend",end);window.removeEventListener("touchcancel",end);delete root.dataset.ptr;set(0);};
  },[enabled]);
}

