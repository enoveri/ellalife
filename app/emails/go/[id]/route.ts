import { db } from "@/lib/programs";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 404 });
  const [r] =
    await db()`update ella.email_jobs set clicked=coalesce(clicked,now()) where id::text=${id} returning path`;
  if (!r) return new Response(null, { status: 404 });
  const url = new URL(r.path, "https://ellalife.org");
  if (url.origin !== "https://ellalife.org")
    return new Response(null, { status: 400 });
  return new Response(null, {
    status: 303,
    headers: {
      Location: url.href,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
