import {db} from "@/lib/programs";
import {imageResponse} from "@/lib/site";
export const dynamic = "force-dynamic";
/** The photo beside Ella's story on the About page. */
export async function GET() {
  const r = (await db()`select story_mime, story_data from ella.site_profile where id and story_data is not null`)[0];
  return r ? imageResponse(r.story_mime, r.story_data, "public, max-age=31536000, immutable") : new Response(null, {status: 404});
}
