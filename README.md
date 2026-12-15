# Tuva Labs portfolio (Next.js + Supabase + Vercel)

Every GitHub repo tagged `portfolio` becomes a project page automatically, with its screenshot, links and status.

## 1. Supabase
Create a project, run `supabase/schema.sql` in the SQL editor, then copy the project URL, anon key and service-role key.

## 2. Prepare your repos (GitHub)
- Add the topic **`portfolio`** to every repo you want shown. Optional topics: `featured` (shows first on Home), a status (`production`, `live`, `in-development`, `completed`), and tech tags (`django`, `react`, `kotlin`, ...).
- For private repos, set `GITHUB_TOKEN` in Vercel to a fine-grained token owned by the GitHub account, with the repo selected and **Metadata: Read-only** permission. The sync only publishes repos tagged `portfolio`; private repository source code remains private, though the project's portfolio details will be public.
- Set the repo's **Website** field to the live URL.
- Screenshot: the site looks for `preview.png`, `screenshot.png` (also .jpg/.webp, and in `docs/`, `assets/`, `public/`), then the first image in the README, then an automatic screenshot of the live site.

## 3. Deploy on Vercel
Push this folder to a new GitHub repo, import it in Vercel, and add the variables from `.env.example`. `CRON_SECRET` and `GITHUB_WEBHOOK_SECRET` are random strings you invent.

For search verification, add `GOOGLE_SITE_VERIFICATION` and/or `BING_SITE_VERIFICATION` in the deployment environment using the verification token supplied by each search platform. These variables are optional; the site exposes `/sitemap.xml`, `/robots.txt` and `/llms.txt` without them.

## 4. First sync and live updates
- First sync: run once with `curl -H "Authorization: Bearer YOUR_CRON_SECRET" https://YOUR-SITE.vercel.app/api/sync`.
- Daily backup sync runs from `vercel.json` (Vercel Hobby allows one cron run per day).
- Instant updates: in each repo, Settings → Webhooks → Add: payload URL `https://YOUR-SITE.vercel.app/api/webhook`, content type `application/json`, secret = `GITHUB_WEBHOOK_SECRET`, event "Just the push event". GitHub personal accounts have no account-wide webhook, so a repo without one appears at the next daily sync.

## Editing a project by hand
In Supabase → Table editor → `projects`, change a field (for example `title`) and add its name to the `overrides` list (e.g. `{title}`). The sync will never overwrite listed fields. `sort` (lower = earlier) is never touched by the sync.

## Run locally
`npm install`, copy `.env.example` to `.env.local`, `npm run dev`. Without Supabase variables the site shows built-in sample data.
