# Ella (ellalife.org)

Web app and installable PWA for Ella, a life coach in Uganda. Members join programmes, book
consultations, track goals, check-ins and a private journal, shop, and chat. Ella runs everything
from **Studio** (`/studio`), mostly on her phone.

This repository is **public**. Never commit keys, connection strings, member data or anyone's
personal details, and never repeat them in commit messages.

`docs/` has older notes per feature. Where they differ, trust the code and this file.

## Working agreements

- Several people and tools push to `main`. Run `git fetch` and start from the latest `origin/main`;
  never overwrite or revert someone else's work.
- A push to `main` **deploys to production** (Vercel project `ella-pwa`). Don't use `vercel deploy`.
- Write for members in plain, warm English. Prices are in UGX and times in East Africa Time.
- Never invent testimonials, a biography, results or other content presented as real.

## Commands

```
npm ci
npm run typecheck
npm run build      # needs the environment variables below; placeholders are enough to build
npm run dev
```

There is no automated test suite. Check changes in a real browser at phone width (390px) and desktop,
as a member and as an admin. `next dev` can generate `AGENTS.md` and change `next-env.d.ts`; don't
commit either. After deleting a route, clear `.next/types` if type checking complains.

Environment variables live in Vercel: `DATABASE_URL`, `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET`,
`RESEND_API_KEY`, `EMAIL_FROM`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`,
`ELLA_COURSE_CLOCK_KEY`, `GOOGLE_CALENDAR_CLIENT_ID`, `GOOGLE_CALENDAR_CLIENT_SECRET`,
`NEXT_PUBLIC_GOOGLE_CLIENT_ID`.

## Stack

Next.js 16 App Router with server actions, React 19, TypeScript, Tailwind 4, Neon Postgres (HTTP
driver), Neon Auth, Resend for email, web push.

## Where things are

| Area | Code |
|---|---|
| Landing page, blog, shop, programmes | `app/page.tsx`, `app/blog`, `app/shop`, `app/programs` |
| Member area ("My space") | `/account` sends people to `app/customer`, `app/studio` or `app/onboarding` |
| Studio | `app/studio/*`, sections listed in `components/studio-nav.tsx` |
| App shell, tab bar, back button | `components/native-shell.tsx`, `components/app-frame.tsx` |
| Database client, form and ID helpers | `lib/programs.ts` (`db`, `member`, `uuid`, `field`, `date`) |
| Sign-in and roles | `lib/auth/server.ts`, `lib/auth/entry.ts`, `lib/auth/admin.ts`, `proxy.ts` |
| Payments and overrides | `lib/payments.ts`, `lib/payment-admin.ts`, `app/payments/actions.ts` |
| Delivery address and maps | `lib/delivery.ts`, `components/checkout-flow.tsx` |
| Shop products, prices, stock and photos | `lib/shop.ts`, `app/studio/shop`, `app/api/product` |
| Forms that keep what was typed | `lib/say.ts` (`tell`, `Say`), `components/safe-form.tsx` |
| Questions that open a filled-in consultation form | `app/ask`, `lib/ask.ts`, `components/ask-draft.tsx` |
| Photos, blog and story content | `lib/site.ts` |
| Question notes scattered on the home page | `lib/notes.ts` (random looks), `components/floating-notes.tsx` (finds places over the finished page) |
| About page and shared home page wording | `lib/about.ts` (originals), edited at `/studio/website/about` |
| Notifications (in-app, email, push) | `lib/notification-deliver.ts` |
| Meeting details in consultation emails | `lib/consultation-about.ts` (pass the appointment to `notice()`) |
| Programme content and alerts | `lib/curriculum.ts`, `lib/course-*.ts` |
| Email sequences | `lib/email-series.ts` |
| Calendar feeds and Google Calendar | `lib/calendar.ts`, `lib/google-*.ts` |
| Goals and accountability | `lib/target-state.ts`, `app/customer/targets`, `app/studio/accountability` |

## Sign-in rules

- `proxy.ts` only protects `/customer`, `/studio`, `/chats` and `/notifications`. Every page and server action must still check
  access itself: `member()` for members, `requireAdmin()` for Studio.
- Always read the session through `auth` in `lib/auth/server.ts`. Next.js doesn't let a page change
  cookies while rendering, so that file skips cookie changes there. Calling the auth library directly
  brings back a crash whenever a session is renewed or has expired.
- Active members stay signed in because `auth.protect` (in `proxy.ts`) and `auth.extend` (in `/api/me`)
  give the sign-in cookie another 7 days. Keep both; Studio never calls `/api/me`.
- Email links open in a browser where people are often signed out, so the page they asked for is carried
  through sign-in as `?next=` (`lib/auth/next.ts`) and every sign-in ends at `/customer/continue`. When
  adding a private page outside `/customer` and `/studio`, add it to the matcher in `proxy.ts`; when
  linking to sign-in from a public page, use `withNext("/auth", path)`.
- For every query on member data, filter by the signed-in user's ID. The database role can read all rows.

## Database

- App tables are in the `ella` schema and the app connects as `ella_app`, which **cannot read**
  `neon_auth`. Use the existing helper functions and views (such as `ella.account_entry` and
  `ella.course_recipients`) instead of querying `neon_auth` from the app.
- Changes go in a new file in `db/migrations/`, named `YYYYMMDD_topic.sql`. Each new table needs row
  level security, a policy for `ella_app` and grants.
- Migrations are applied by hand: first on a Neon **test branch**, then on production **before**
  pushing code that needs them. Keep them additive so the live version keeps working meanwhile.
- Test with the test branch, never with production data.
- Use `db().transaction([...])` when several writes must succeed together.
- Uploaded images are resized in the browser, checked on the server and stored in Postgres.

## Payments, delivery and overrides

Decisions already made by the owner:

- Payments are **manual**. Members send mobile money to the number set in Studio > Payments, then Ella
  confirms it. There is no MTN or Airtel integration. Until a number is set, only cash on delivery works.
- The payer's mobile number and registered name are required; the transaction ID is optional.
- **Cash on delivery is only for shop products.** Programmes and consultations are mobile money only.
- **Every shop order needs a delivery location**, however it is paid: district, area, and a landmark or
  a shared map pin.
- Ella can **override anything** by hand: orders, items, fees, payments and programme access. Record
  each manual change with `audit()` in the same transaction as the change.
- Confirming a payment gives access or marks the order paid through `paymentEffects()`. Un-confirming
  never removes programme access; Ella does that from the client's profile.
- Prices and totals are always worked out on the server, never taken from the browser. Checkout sends the
  total the member saw, and stops if a price changed meanwhile.
- Products live in `ella.products`. `stock` is null when Ella doesn't count a product; otherwise database
  triggers take and return it as orders are placed, edited, cancelled or restored. Don't change stock in
  order code. A product that has been ordered is hidden, never deleted.

## Other product decisions

- The member tab is called "My space" and opens first in the installed app. It shows the member's
  photo, their Google photo, or a coloured initial.
- The journal is private. Ella sees an entry only if the member shares it.
- Stories stay hidden until Ella approves them. Story links let people without an account send one.

## Design

Aim for a premium native app feel. Keep the brand colours; tokens and components are in `app/premium.css`.

- Cream `#FFF2EC`, card `#FFFCFA`, blush `#F6DAD5`, rose `#9D4455`, deep rose `#833646`, ink `#452C29`.
- Fraunces for headings and Inter for text, both self-hosted.
- Reuse `ui-card`, `ui-btn`, `ui-btn-secondary`, `ui-input`, `ui-chip`, `ui-list`, `ui-row`, `ui-link`
  and `dash-add` before writing new styles.
- CSS outside a cascade layer beats the `ui-*` classes. On phones an older rule turns `grid-cols-3`
  into two columns; use flex or custom columns when you need three.
- The shell already has a back button, so don't add another back link to member pages.

## Scheduled jobs

- `/api/cron/reminders`: every 15 minutes from `.github/workflows/reminders.yml`, plus daily from Vercel.
- `/api/cron/course-alerts`: called by the separate scheduler in `ops/course-clock.mjs`.
- Both need their secret and must be safe to run twice without sending anything twice.

## Before pushing to `main`

1. Apply any migration to the test branch, check it, then apply it to production.
2. Pass `npm run typecheck` and `npm run build`.
3. Check the diff for secrets, test sign-in code and generated files.
4. Push, wait for the Vercel deployment to be ready, then check for new runtime errors.
