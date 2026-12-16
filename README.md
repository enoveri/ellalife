# Ella PWA
Noncommercial development build. Next.js App Router, React, TypeScript, Tailwind CSS, shadcn-style components. Source is intended for a public personal repository, without credentials or real customer data.
## Run
npm install
npm run build
npm run dev
## Current features
Responsive catalogue and cart, checkout summary, installable PWA, fictional customer profile, local Studio with CRUD for products, events, assets, newsletters, articles and sample order statuses. Studio data is browser-local; it does not change the public catalogue yet.
## Backend preparation
Create a dedicated Supabase project, review and test supabase/schema.sql in isolation, then configure the two public environment variables shown in .env.example. Auth screen supports sign-up, sign-in and password recovery; /customer reads the authenticated owner's profile and orders via RLS. Do not set real credentials until the database and auth configuration have been verified. Real order submission, secure Studio, private assets, consent-based email delivery and provider onboarding remain to be implemented. No payment or customer data should be handled on Hobby hosting. Never commit secret or service-role keys. Existing photos reference the prior demo pending asset migration. No browser test or Lighthouse score has been claimed.
## Deployment
This repo is the source of truth for ellalife.org. The Vercel project `ella-pwa` is connected to it: every push to `main` deploys to production, and other branches get preview deployments. Do not deploy with `vercel deploy` from a local copy; push to GitHub instead. Environment variables live in Vercel project settings, not in this repo.
