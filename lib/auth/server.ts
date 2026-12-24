import "server-only";
import {createNeonAuth} from "@neon/auth/next/server";
import {createAuthServer,extractNeonAuthCookies,NEON_AUTH_SESSION_COOKIE_NAME,NEON_AUTH_SESSION_DATA_COOKIE_NAME,serializeSetCookie} from "@neon/auth/server";
import {cookies,headers} from "next/headers";
import type {NextRequest} from "next/server";
import {CONTINUE,NEXT_COOKIE,safeNext} from "@/lib/auth/next";

const baseUrl=process.env.NEON_AUTH_BASE_URL!,secret=process.env.NEON_AUTH_COOKIE_SECRET!,sessionDataTtl=60;
const neonAuth=createNeonAuth({baseUrl,cookies:{secret,sessionDataTtl}});

// Reading the session can renew or clear its cookie. Next.js allows that in actions and
// route handlers but throws while a page renders, which used to crash the page (My space
// first of all). Here the session is still read and the cookie change is skipped.
const reader=createAuthServer({baseUrl,cookieSecret:secret,sessionDataTtl,context:async()=>{
  const jar=await cookies(),head=await headers();
  return {
    getCookies:()=>extractNeonAuthCookies(head),
    setCookie(name,value,options){try{jar.set(name,value,options)}catch{/* rendering a page: cookies are read-only */}},
    getHeader:name=>head.get(name),
    getOrigin:()=>head.get("origin")||head.get("referer")?.split("/").slice(0,3).join("/")||"",
    getFramework:()=>"nextjs",
  };
}});

// Neon Auth ends a sign-in after 7 days without use and extends it as members use the app, but the
// extended date often never reaches the browser, whose cookie then expires while the sign-in is still
// good. So whenever a sign-in has just been checked, its cookie is given another 7 days.
// This only changes how long the browser keeps it: Neon Auth still decides whether it is valid.
const keep={path:"/",maxAge:7*24*60*60,httpOnly:true,secure:true,sameSite:"lax"} as const;

const guard=neonAuth.middleware({loginUrl:"/auth"});
/** Protects a page (see proxy.ts) and keeps active members signed in. */
async function protect(request:NextRequest){
  const response=await guard(request);
  // Signed out: remember the page they asked for, so signing in continues there.
  const location=response.headers.get("location");
  if(location){
    const to=new URL(location,request.url);
    if(to.pathname==="/auth"){
      const asked=request.nextUrl.pathname+request.nextUrl.search;
      const next=safeNext(asked)||(request.nextUrl.pathname===CONTINUE?safeNext(request.cookies.get(NEXT_COOKIE)?.value):"");
      to.search=next?"?next="+encodeURIComponent(next):"";
      response.headers.set("location",to.href);
    }
    return response;
  }
  const token=request.cookies.get(NEON_AUTH_SESSION_COOKIE_NAME)?.value;
  const set=response.headers.getSetCookie();
  // The library saves fresh session data (at most once a minute) only after checking with Neon Auth.
  const checked=set.some(c=>c.startsWith(NEON_AUTH_SESSION_DATA_COOKIE_NAME+"=")&&!c.startsWith(NEON_AUTH_SESSION_DATA_COOKIE_NAME+"=;"));
  const handled=set.some(c=>c.startsWith(NEON_AUTH_SESSION_COOKIE_NAME+"="));
  if(token&&checked&&!handled)response.headers.append("Set-Cookie",serializeSetCookie({name:NEON_AUTH_SESSION_COOKIE_NAME,value:token,...keep}));
  return response;
}

/** The same for a route handler. Call it only once getSession() has returned a user. */
async function extend(){
  const jar=await cookies(),token=jar.get(NEON_AUTH_SESSION_COOKIE_NAME)?.value;
  if(token)jar.set(NEON_AUTH_SESSION_COOKIE_NAME,token,keep);
}

export const auth={getSession:reader.getSession,handler:neonAuth.handler,protect,extend};
