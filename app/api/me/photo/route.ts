import {auth} from "@/lib/auth/server";
import {db} from "@/lib/programs";
import {imageResponse} from "@/lib/site";
export const dynamic="force-dynamic";
/** The signed-in member's own profile photo. */
export async function GET(){
  const {data}=await auth.getSession().catch(()=>({data:null}));
  if(!data?.user)return new Response(null,{status:401});
  const r=(await db()`select mime,data from ella.profile_photos where user_id=${data.user.id}::uuid`)[0];
  return r?imageResponse(r.mime,r.data,"private, max-age=31536000, immutable"):new Response(null,{status:404});
}
