import {NextResponse} from "next/server";
import {auth} from "@/lib/auth/server";
import {db} from "@/lib/programs";
export const dynamic="force-dynamic";

/** Unread notification count for the badge in the app header. */
export async function GET(){
  const {data}=await auth.getSession().catch(()=>({data:null}));
  const id=data?.user?.id;
  if(!id)return NextResponse.json({count:0},{headers:{"Cache-Control":"private, no-store"}});
  const r=await db()`select count(*)::int as n from ella.community_notifications where user_id=${id}::uuid and read_at is null`;
  return NextResponse.json({count:Number(r[0]?.n)||0},{headers:{"Cache-Control":"private, no-store"}});
}
