import {randomBytes} from "node:crypto";import {NextResponse} from "next/server";export const dynamic="force-dynamic";
export async function GET(){const nonce=randomBytes(32).toString("hex");const r=NextResponse.json({nonce},{headers:{"Cache-Control":"private, no-store"}});r.cookies.set("__Secure-ella-one-tap",nonce,{httpOnly:true,secure:true,sameSite:"strict",path:"/",maxAge:300});return r;}
