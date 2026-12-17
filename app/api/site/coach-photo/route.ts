import {db} from "@/lib/programs";
import {imageResponse} from "@/lib/site";
export const dynamic="force-dynamic";
/** The coach photo on the landing page. */
export async function GET(){
  const r=(await db()`select photo_mime,photo_data from ella.site_profile where id and photo_data is not null`)[0];
  return r?imageResponse(r.photo_mime,r.photo_data,"public, max-age=31536000, immutable"):new Response(null,{status:404});
}
