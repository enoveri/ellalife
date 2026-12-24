# Ella

The web app and installable phone app behind [ellalife.org](https://ellalife.org), for Ella, a life coach in
Uganda. Built with Next.js, React, TypeScript, Tailwind CSS and Neon Postgres.

- **Everyone:** the home and About pages, blog, programmes, shop, and questions that open a filled-in
  consultation form.
- **Members ("My space"):** programmes, consultations and booking, goals, check-ins, a private journal,
  orders, chats and reminders.
- **Studio:** where Ella runs everything: clients, programmes, prices, calendar, consultations, payments,
  orders, shop products, website content, email sequences and notifications.

## Run it

```
npm ci
npm run dev
npm run typecheck
npm run build
```

Copy `.env.example` to `.env.local` and fill it in. Use a test database, never the live one.

## Deployment

This repository is the source of truth. The Vercel project `ella-pwa` is connected to it: every push to `main`
deploys to production, and other branches get preview deployments. Do not run `vercel deploy` from a local
copy. Environment variables live in Vercel, not here.

The repository is public: never commit keys, connection strings or anyone's personal details.

`CLAUDE.md` explains how the code is organised, the rules for the database, payments and design, and what to
check before pushing.
