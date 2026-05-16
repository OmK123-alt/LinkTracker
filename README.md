# 🎯 MPSC Link Tracker

Track every click from Instagram, Telegram, WhatsApp, and any platform.

---

## How It Works

1. You create a **tracking link** in the dashboard (e.g. `/api/r/june-batch-ig`)
2. You share that short link on Instagram / Telegram
3. When a student clicks → app records device, country, time → redirects to your real batch link
4. Dashboard shows you total clicks, per-day graph, device breakdown

---

## Tech Stack

- **Next.js** — Frontend + API routes
- **Supabase** — Database (PostgreSQL)
- **Vercel** — Hosting + auto geo-detection (country, city)
- **Tailwind CSS** — Styling

---

## Setup Guide

### Step 1 — Supabase

1. Go to https://supabase.com → New Project
2. Open **SQL Editor** → paste the entire contents of `supabase-schema.sql` → Run
3. Go to **Settings → API** → copy:
   - Project URL
   - `anon` public key
   - `service_role` secret key

### Step 2 — Local Setup

```bash
# Clone or unzip the project
cd mpsc-link-tracker

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Fill in your Supabase values + choose an ADMIN_PASSWORD
```

### Step 3 — Run Locally

```bash
npm run dev
# Open http://localhost:3000
```

### Step 4 — Deploy to Vercel

```bash
# Install Vercel CLI if needed
npm i -g vercel

vercel
# Follow prompts — it will ask you to link your project

# Add environment variables in Vercel dashboard:
# Settings → Environment Variables → add all 5 from .env.example
```

Or connect your GitHub repo to Vercel for auto-deploy on every push.

---

## How to Use

### Creating a Link

| Field | Example | Notes |
|-------|---------|-------|
| Label | June Batch — Instagram | Your internal name |
| Destination URL | https://mpscapp.com/batch/june | Where student lands |
| Platform | Instagram | For filtering |
| Custom Slug | june-ig | Optional — makes URL readable |

Generated link: `https://your-app.vercel.app/api/r/june-ig`

Share this on Instagram. Done.

### Dashboard Password

Set `ADMIN_PASSWORD` in your `.env.local` and Vercel environment variables.
Default in example: `mpsc2024` — **change this!**

---

## Analytics You Get Per Link

- ✅ Total clicks
- ✅ Clicks in last 24h / 7 days / 30 days
- ✅ Device breakdown (mobile / desktop / tablet)
- ✅ Country breakdown (automatic via Vercel)
- ✅ Daily click graph (last 14 days)

---

## Privacy

- Raw IPs are **never stored** — only a hashed version for deduplication
- No cookies, no tracking pixels
- GDPR friendly

---

## Folder Structure

```
mpsc-link-tracker/
├── pages/
│   ├── index.js              ← Dashboard UI
│   └── api/
│       ├── links.js          ← Create / list / delete links
│       ├── r/[slug].js       ← Redirect + record click
│       └── analytics/[id].js ← Analytics data per link
├── lib/
│   └── supabase.js           ← DB client
├── styles/
│   └── globals.css
├── supabase-schema.sql       ← Run this in Supabase first!
├── .env.example              ← Copy to .env.local
└── package.json
```
