import {db,uuid} from "@/lib/programs";
import {getAdmin} from "@/lib/auth/admin";
import {imageResponse} from "@/lib/site";
export const dynamic="force-dynamic";
/** A blog post's cover. Drafts' covers are shown to admins only. */
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
  let id:string;try{id=uuid((await params).id)}catch{return new Response(null,{status:404})}
  const r=(await db()`select cover_mime,cover_data,published_at is not null and published_at<=now() as live from ella.blog_posts where id=${id}::uuid and cover_data is not null`)[0];
  if(!r||(!r.live&&!(await getAdmin())))return new Response(null,{status:404});
  return imageResponse(r.cover_mime,r.cover_data,r.live?"public, max-age=31536000, immutable":"private, no-store");
}
