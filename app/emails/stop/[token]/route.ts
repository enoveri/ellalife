import { db } from "@/lib/programs";
function page(done: boolean) {
  return new Response(
    '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ella email preferences</title><main style="margin:12vh auto;padding:30px;max-width:480px;background:#fff5ed;color:#693345;border-radius:25px"><h1>ella.</h1>' +
      (done
        ? "<p>This email series has been stopped. Your other subscriptions are unchanged.</p>"
        : '<h2>Stop this email series?</h2><form method="post"><button style="background:#813349;color:white;border:none;border-radius:22px;padding:14px 24px">Unsubscribe</button></form>') +
      "</main>",
    {
      headers: {
        "Content-Type": "text/html;charset=utf-8",
        "Cache-Control": "no-store",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex",
      },
    },
  );
}
export function GET() {
  return page(false);
}
export async function POST(
  req: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const rows =
    await db()`with stopped as(update ella.email_members m set stopped=now() from ella.email_series s where m.series_id=s.id and m.token::text=${token} returning m.user_id,s.program_id,s.welcome), synced as(update ella.course_preferences p set subscribed=null from stopped x where x.welcome and p.program_id=x.program_id and p.user_id=x.user_id) select 1 from stopped`;
  return rows.length
    ? page(true)
    : new Response("This link is invalid.", { status: 404 });
}
