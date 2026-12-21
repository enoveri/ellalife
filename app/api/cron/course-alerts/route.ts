import {courseAlerts} from "@/lib/course-alerts";
import {db} from "@/lib/programs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.ELLA_COURSE_CLOCK_KEY;
  if (!secret || req.headers.get("authorization") !== "Bearer " + secret) {
    return new Response(null, {status: 401});
  }
  const result = await courseAlerts();
  await db()`insert into ella.alert_clock(last_run) values(now()) on conflict(singleton) do update set last_run=now()`;
  return Response.json(result, {headers: {"Cache-Control":"no-store"}});
}
