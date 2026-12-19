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
`npm install`, copy `.env.example` to `.env.local`, `npm run dev`. Both the TUVA LABS project pages and Humphrey's personal portfolio use the same project list: GitHub repos tagged `portfolio`, synced to Supabase, with built-in sample data when Supabase is unavailable.

## M-Pesa invoice checkout

The public amount-entry checkout is available at `/checkout`; add `pay.tuvalabs.co.ke` to the Vercel project to serve it at that domain. Shareable fixed-amount invoice links are also available. Invoice amounts are stored server-side, public URLs use random tokens whose hashes are stored in Supabase, and only the verified Daraja callback marks an invoice paid.

1. Apply `supabase/migrations/20261216_mpesa_payments.sql` and `supabase/migrations/20261216_quick_checkout_rate_limit.sql` in the Supabase SQL Editor.
2. Add the variables listed in `.env.example` to Vercel. Keep all Daraja credentials, `PAYMENT_LINK_SECRET`, and `MPESA_CALLBACK_TOKEN` server-only. Existing Supabase service-role settings must be present too.
3. This Till is configured for live checkout with `MPESA_ENV=production` and `MPESA_TRANSACTION_TYPE=CustomerBuyGoodsOnline`. Use the production Daraja app credentials. Set `MPESA_SHORTCODE` to the Store/Head Office number used for Daraja go-live and the passkey, and set `MPESA_PARTY_B` to the Till number customers pay. These can be different numbers.
4. Generate separate long random values for `MPESA_CALLBACK_TOKEN` and `PAYMENT_LINK_SECRET`.
5. After deploy, run this from PowerShell in the repository folder to create a link (it copies the link to your clipboard):

   ```powershell
   $env:PAYMENT_LINK_SECRET = Read-Host "Enter PAYMENT_LINK_SECRET"
   .\scripts\new-payment-link.ps1 -AmountKes 25000 -Description "Website project deposit" -ClientName "Client name"
   ```

Card checkout is available on `/checkout` and invoice links using a TUVA LABS card form and Paystack's direct Charge API. Apply `supabase/migrations/20261219_paystack_card_checkout.sql` and add the server-only `PAYSTACK_SECRET_KEY` from the Paystack dashboard to Vercel. The server sends card data directly to Paystack without storing it, handles bank verification prompts, and verifies the transaction and amount before marking an invoice paid. Direct card charging requires PCI DSS compliance and Paystack approval; use only after both are confirmed. Configure the Paystack integration to accept KES.

For the public amount-entry page, add `pay.tuvalabs.co.ke` under Vercel Project Settings → Domains, then create the DNS record Vercel displays. Its root URL rewrites to `/checkout`. The client can also open a fixed-amount invoice link, enter their Safaricom number, and approve the STK prompt on their phone. Invoice links expire after 30 days. The callback requires the site to be deployed on public HTTPS. STK initiation alone is not proof of payment; wait for the checkout page to report “Payment received” and retain the M-Pesa receipt. Create a new invoice link for another attempt after an unsuccessful request.
