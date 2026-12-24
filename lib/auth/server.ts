import "server-only";
import {createNeonAuth} from "@neon/auth/next/server";
import {createAuthServer,extractNeonAuthCookies} from "@neon/auth/server";
import {cookies,headers} from "next/headers";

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

export const auth={getSession:reader.getSession,handler:neonAuth.handler,middleware:neonAuth.middleware};
