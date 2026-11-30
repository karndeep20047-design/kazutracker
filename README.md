# StockFlow — Inventory Transfer Tracking

A modern, responsive inventory transfer & Stock In counting web app featuring **Apple Liquid Glass** controls, **per-digit blur number transitions**, automatic saving, live sub-notes, adaptive **Graph / Sheet / Vertical / Horizontal** views, Profile Settings, and one-click **Excel (.xlsx), CSV, and Print** reports.

## 100% Free Tech Stack

| Layer | Technology | Free Tier |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router, React 19, TypeScript) | Open Source |
| **Styling & Motion** | Tailwind CSS v4 + Framer Motion | Open Source |
| **Charts & Export** | Recharts + SheetJS (`xlsx`) | Open Source |
| **Hosting** | Vercel Hobby Plan (auto-deploys from GitHub) | Free forever |
| **Cloud Database** | Neon Serverless PostgreSQL + Drizzle ORM | Free forever (1 GB storage, never pauses permanently) |
| **Zero-Config Mode** | Browser Local Storage fallback | Works offline / locally before connecting Neon |

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). It works immediately in Local Storage mode with zero database setup required.

## Deploy to Vercel + Neon PostgreSQL (Free)

1. Push this repository to GitHub.
2. Go to [vercel.com](https://vercel.com), click **Add New → Project**, and import your GitHub repo.
3. In Vercel Project Settings → **Storage** (or [neon.tech](https://neon.tech)), create a free **Neon PostgreSQL** database and connect it so `DATABASE_URL` is added to your environment variables.
4. Push the Drizzle schema once:
   ```bash
   npx drizzle-kit push
   ```
5. Redeploy — StockFlow automatically switches from Local Storage to **Neon Cloud DB** and auto-syncs every edit across all your devices!
