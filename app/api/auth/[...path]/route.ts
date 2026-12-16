import {auth} from "@/lib/auth/server";import {cookies} from "next/headers";import {NextResponse} from "next/server";
export const dynamic="force-dynamic";
const handler=auth.handler();export const GET=handler.GET;
export async function POST(...args:Parameters<typeof handler.POST>){const req=args[0];if(new URL(req.url).pathname.endsWith("/sign-in/social")){const b=await req.clone().json().catch(()=>null);if(b?.idToken){const jar=await cookies();const expected=jar.get("__Secure-ella-one-tap")?.value;if(req.headers.get("origin")!=="https://ellalife.org"||!expected||b.provider!=="google"||b.idToken.nonce!==expected)return NextResponse.json({message:"Please retry Google sign-in."},{status:403});jar.delete("__Secure-ella-one-tap");}}return handler.POST(...args);}
