import { requireAdmin } from "@/lib/auth/admin";
import { db, uuid } from "@/lib/programs";
import { art } from "@/lib/course-design";
import { revalidatePath } from "next/cache";
import { PriceRow } from "@/components/price-row";
import Link from "next/link";
export const dynamic = "force-dynamic";
async function update(previous: string, f: FormData) {
  "use server";
  await requireAdmin();
  const id = uuid(f.get("id")),
    version = uuid(f.get("version"));
  const price = f.get("mode") === "free" ? 0 : Number(f.get("amount"));
  if (
    !Number.isSafeInteger(price) ||
    price < 0 ||
    price > 100000000 ||
    (!price && f.get("mode") !== "free")
  )
    return "Enter a whole amount between 1 and 100,000,000 UGX.";
  const [saved] =
    await db()`update ella.programs set price_ugx=${price},design_version=gen_random_uuid() where id=${id} and design_version=${version} returning id`;
  if (!saved) return "The programme changed. Refresh before saving again.";
  for (const path of [
    "/",
    "/programs",
    "/programs/" + id,
    "/studio/pricing",
    "/studio/programs",
    "/studio/programs/" + id,
  ])
    revalidatePath(path);
  return "Saved";
}
export default async function Pricing() {
  await requireAdmin();
  const rows =
    await db()`select id,title,price_ugx,published,category,art_id,design_version from ella.programs order by published desc,title`;
  return (
    <section className="mx-auto max-w-6xl space-y-5 px-5 py-8">
      <p className="ui-eyebrow">Ella Studio · Programmes</p>
      <h1 className="font-display text-4xl">Programme pricing</h1>
      <p>
        Set the fee for each new enrolment in Ugandan shillings. Saving updates
        the public price and flyer immediately. Existing enrolments keep their
        access.
      </p>
      {rows.map((p) => (
        <PriceRow
          key={p.id}
          id={p.id}
          version={p.design_version}
          amount={Number(p.price_ugx)}
          title={p.title}
          cover={art(p)}
          published={p.published}
          save={update}
        />
      ))}
      <Link href="/studio/programs" className="ui-link">
        Manage programmes
      </Link>
    </section>
  );
}
