import Link from "next/link";
import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/programs";
import codes from "@/lib/currencies.json";
import { art, pace, ugx, categories } from "@/lib/course-design";
import { ArrowUpRight, Clock3, BookOpen } from "lucide-react";
const local = cache(async () => {
  const h = await headers();
  const { data } = await auth.getSession().catch(() => ({ data: null }));
  const country = data?.user
    ? (
        await db()`select country_code from ella.profiles where user_id=${data.user.id}::uuid`
      )[0]?.country_code
    : null;
  const code = String(
    country || h.get("x-vercel-ip-country") || "UG",
  ).toUpperCase();
  const currency = (codes as Record<string, string>)[code];
  if (!currency || currency === "UGX") return null;
  try {
    const response = await fetch("https://open.er-api.com/v6/latest/UGX", {
      next: { revalidate: 43200 },
      signal: AbortSignal.timeout(3500),
    });
    const j = await response.json(),
      rate = Number(j.rates?.[currency]);
    if (
      j.result === "success" &&
      j.base_code === "UGX" &&
      rate > 0 &&
      Date.now() - Number(j.time_last_update_unix) * 1000 < 604800000
    )
      return { currency, rate };
  } catch {}
  return null;
});
export async function localEstimate(amount:number){
  const fx=amount?await local():null
  if(!fx)return null
  return new Intl.NumberFormat("en",{style:"currency",currency:fx.currency,currencyDisplay:"code"}).format(fx.rate*amount)
}
export async function Price({
  amount,
  detail = false,
}: {
  amount: number;
  detail?: boolean;
}) {
  const formatted = await localEstimate(amount);
  if(!formatted)return <strong className="course-price">{ugx(amount)}</strong>
  return (
    <span className="course-price">
      ≈ {formatted}
      <small>
        Pay {ugx(amount)}
        {detail && (
          <>
            {" "}
            ·{" "}
            <a
              href="https://www.exchangerate-api.com"
              target="_blank"
              rel="noreferrer"
            >
              Rates by ExchangeRate-API
            </a>
          </>
        )}
      </small>
    </span>
  );
}
export async function RateCredit({ paid }: { paid: boolean }) {
  return paid && (await local()) ? (
    <a
      className="ui-link text-xs"
      href="https://www.exchangerate-api.com"
      rel="noreferrer"
      target="_blank"
    >
      Local estimates by ExchangeRate-API
    </a>
  ) : null;
}
export function CourseCard({ p }: { p: Record<string, any> }) {
  return (
    <Link href={"/programs/" + p.id} className="course-tile">
      <div className="course-image">
        <img src={art(p)} alt="" />
        <span>
          <BookOpen size={14} />
          {categories[p.category]}
        </span>
      </div>
      <div className="course-copy">
        <div className="course-facts">
          <span>
            <Clock3 size={16} />
            {pace(p)}
          </span>
          <Price amount={+p.price_ugx} />
        </div>
        <h2>{p.title}</h2>
        <p className="line-clamp-3">{p.description}</p>
        <strong className="explore">
          Explore programme <ArrowUpRight size={18} />
        </strong>
      </div>
    </Link>
  );
}
