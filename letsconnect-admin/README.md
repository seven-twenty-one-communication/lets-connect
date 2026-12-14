# LetsConnect Admin Portal (Next.js + Tailwind CSS)

Operations, host pricing/approval, user moderation, and financial ledger portal wired directly to `letsconnect-backend`.

## Features

- **Admin Auth & Dev Sandbox Mode:** OTP login via `/api/v1/auth/send-otp` & `/api/v1/auth/verify-otp` with JWT session persistence and one-click Dev Admin role promotion when running the backend in `dev` sandbox profile.
- **Host Approvals & Rate Control:** Review mobile host applications (name, verified mobile number, gender, languages, preferred time slots), assign per-minute calling coin rate and host payout percentage before approving, or edit rates and online availability for approved hosts.
- **Host UPI Money Payouts:** Review host withdrawal requests submitted from the mobile app, copy UPI IDs, approve requests, mark paid with UTR/bank transaction reference, or reject with automatic earned-coin refund.
- **Users & Wallets:** Search callers/hosts, manually credit or debit calling coins with an audit reason, and suspend/ban/reactivate accounts.
- **Safety Reports:** Moderate in-call user reports (`OPEN`, `REVIEWED`, `ACTIONED`) with one-click Action & Ban.
- **Voice Calls & Coin Ledger:** Live call billing history with one-click **Force End** for active/ringing calls, plus the full wallet transaction audit trail.
- **App Catalog (Coin Packs, Virtual Gifts, Topics):** Create, edit, and enable/disable recharge coin packages, in-call virtual gifts, and Discover topic categories.
- **Web Host Leads (`/expert`):** Manage incoming creator applications submitted via the public `/expert` landing page.

## Setup & Run Locally

```bash
# 1. Configure backend URL (defaults to http://localhost:8080/api/v1)
cp .env.example .env.local

# 2. Install dependencies
npm install

# 3. Start development server on http://localhost:3000
npm run dev
```

Make sure `letsconnect-backend` is running on port `8080` (for local testing with sandbox OTP & Dev Admin promotion, run `./gradlew bootRun --args='--spring.profiles.active=dev'` inside `letsconnect-backend`).
