import { db } from "@/lib/programs";
export async function GET() {
  const [row] =
    await db()`select encode(r.file_data,'base64') as bytes from ella.program_resources r join ella.programs p on p.id=r.program_id where p.id='6561d119-fb80-41df-9c41-25dcab8eef9d' and p.published and r.file_name='Dream-Life-Blueprint.pdf' and r.archived_at is null and r.external_url is null limit 1`;
  if (!row?.bytes) return new Response("Workbook unavailable", { status: 404 });
  return new Response(Uint8Array.from(Buffer.from(row.bytes, "base64")), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        'attachment; filename="My-Dream-Life-Blueprint.pdf"',
      "X-Content-Type-Options": "nosniff",
    },
  });
}
