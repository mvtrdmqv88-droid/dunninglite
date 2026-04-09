# DunningLite

Lightweight dunning automation for small subscription businesses. Monitor Stripe, retry failed payments on a smart schedule, and send friendly emails — all in 5 minutes of setup.

**Recover 30–70% of failed payments automatically.**

---

## Features

- Stripe Webhook integration (`invoice.payment_failed`, `customer.subscription.updated`)
- Smart retry schedule: +1 day, +3 days, +7 days (Pro: customisable)
- 3 friendly email templates via Resend
- Recovery dashboard with status tracking and revenue stats
- Owner email notifications on recovery
- PayPal Checkout for Pro upgrade ($29/month)

## Quick Start

### 1. Clone & install

```bash
git clone https://github.com/fixitdev/dunninglite.git
cd dunninglite
npm install
```

### 2. Configure environment variables

Copy `.env.local.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
STRIPE_SECRET_KEY=sk_live_...
RESEND_API_KEY=re_...
NEXT_PUBLIC_APP_URL=https://your-domain.com
CRON_SECRET=your_random_secret
```

### 3. Run database migrations

In your Supabase project, run the SQL in `supabase/migrations/001_initial_schema.sql`.

### 4. Configure Stripe Webhook

1. Stripe Dashboard → Developers → Webhooks → Add endpoint
2. URL: `https://your-domain.com/api/webhooks/stripe`
3. Events: `invoice.payment_failed`, `customer.subscription.updated`
4. Copy the Signing secret → paste in DunningLite Settings

### 5. Deploy to Vercel

```bash
vercel deploy
```

Vercel Cron (`vercel.json`) will run the retry job every hour automatically.

## Plan Limits

| Feature | Free | Pro ($29/mo) |
|---|---|---|
| Stripe accounts | 1 | Unlimited |
| Failed payments / month | 10 | Unlimited |
| Email templates | Fixed | Custom branded |
| Retry intervals | Fixed (1/3/7 days) | Customisable |
| Slack notifications | — | Included |
| Weekly digest | — | Included |

## Tech Stack

- Next.js 14 (App Router) + Tailwind CSS
- Supabase (PostgreSQL + Auth)
- Stripe SDK (webhook verification)
- Resend (transactional emails)
- Vercel Cron (hourly retry job)
- PayPal Checkout JS SDK

## Support & Feedback

- **Bug Report**: [Open a bug report](https://github.com/fixitdev/dunninglite/issues/new?template=bug_report.md&labels=bug)
- **Feature Request**: [Request a feature](https://github.com/fixitdev/dunninglite/issues/new?template=feature_request.md&labels=enhancement)
- **General issues**: [Browse all issues](https://github.com/fixitdev/dunninglite/issues)

---

Made with ❤️ by [FixItDev](https://fixitdev.com)
