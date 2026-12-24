import {NextResponse} from "next/server";
import {auth} from "@/lib/auth/server";
import {db} from "@/lib/programs";
import {letterAvatar,photoUrl} from "@/lib/site";
export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};

/** Who is signed in, for the app shell: name, photo (or a letter avatar) and unread count. */
export async function GET(){
  const {data}=await auth.getSession().catch(()=>({data:null}));
  const u=data?.user;
  if(!u)return NextResponse.json({signedIn:false},{headers});
  await auth.extend();
  const s=db();
  const [r,p,photo]=await Promise.all([
    s`select count(*)::int as n from ella.community_notifications where user_id=${u.id}::uuid and read_at is null`,
    s`select display_name from ella.profiles where user_id=${u.id}::uuid`,
    photoUrl(u).catch(()=>null),
  ]);
  const name=String(p[0]?.display_name||u.name||"");
  return NextResponse.json({signedIn:true,name,photo,...letterAvatar(name||u.email||""),unread:Number(r[0]?.n)||0},{headers});
}
