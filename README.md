# LendLoop

> **Borrow what you need. Lend what you don't.**

LendLoop is a neighborhood tool-lending board built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Clerk**, **Convex**, and **self-hosted n8n** automated workflows.

It demonstrates server-enforced role-based access control (RBAC), strict public/private data minimization, bidirectional **HMAC-SHA256** webhook authentication with replay protection, idempotent status write-backs, retry/error-handling workflows, and a visible per-loan automation activity timeline.

## Preview

![LendLoop landing page showing Samson Nnah's Workplace, n8n workflow panel, and public read-only tool shelf](docs/screenshots/landing-page.png)

---

## Table of Contents
1. [Core Features](#core-features)
2. [Architecture & Data Flow](#architecture--data-flow)
3. [Repository Structure](#repository-structure)
4. [Prerequisites](#prerequisites)
5. [Local Setup](#local-setup)
6. [n8n Workflows & Security Contract](#n8n-workflows--security-contract)
7. [Environment Variables Reference](#environment-variables-reference)
8. [Verification & Security Checks](#verification--security-checks)
9. [Security & Data-Minimization Decisions](#security--data-minimization-decisions)
10. [What I Would Change for Production](#what-i-would-change-for-production)

---

## Core Features

> **Samson Nnah's Workplace** - designed and implemented by Samson C. A. Nnah (`https://samsonnnah.name.ng/`).

### Public Read-Only Experience (`/`)
- Displays available neighborhood tools fetched via `tools.listPublicCatalog`.
- **Strict data minimization:** returns **only** `{ _id, name, category }` - zero owner names, emails, descriptions, IDs, or loan history are queried or exposed to unauthenticated visitors.
- Prominent **Sign in to lend or borrow** action wired to Clerk.
- Graceful demo-preview fallback when `.env.local` keys are not configured yet (so reviewers can inspect UI layout immediately).

### Authenticated Member Experience
- **All tools:** Browse listings with live availability status (`Available` / `On loan`), category filtering (`power_tools`, `garden`, `kitchen`, `camping`, `hand_tools`, `automotive`, `other`), condition labels, and `Trusted Lender` badges.
- **My listings:** Create, edit, and soft-delete (`isArchived`) only your own tool listings.
- **My requests:** Request to borrow tools for a `YYYY-MM-DD` date range, track approval status, and view the bonus **automation activity timeline** (e.g., `Reminder sent 2 days ago`, delivery attempts, acknowledgements).
- **Incoming requests:** Approve or decline pending requests on your own tools, and mark approved loans as returned.

### Server-Side Role-Based Access Control (RBAC)
All authorization rules are enforced inside **Convex queries and mutations** (`convex/lib/rbac.ts`), never only in React UI visibility:

| Capability | `user` | `admin` |
|---|---|---|
| View public read-only catalog (`name`, `category`) | Yes | Yes |
| Browse tools, filter by category, request to borrow | Yes | Yes |
| Create / edit / delete own listings | Yes | Yes |
| Remove another user's listing | No (403 error thrown) | Yes |
| Approve / decline / mark returned on own tool loans | Yes | Yes |
| View all loans across the platform | No (403 error thrown) | Yes |
| Mark/unmark a lender as **Trusted Lender** | No (403 error thrown) | Yes |

Role assignment occurs strictly server-side during `users.syncCurrentUser` using the `ADMIN_EMAILS` Convex environment variable; clients cannot pass or escalate roles.

---

## Architecture & Data Flow

```text
Browser (Next.js App Router + Clerk + Tailwind CSS)
        │  Clerk JWT (applicationID: "convex")
        ▼
Convex Backend
  ├── convex/schema.ts         (users, tools, loans, automationEvents)
  ├── convex/lib/rbac.ts       (getAuthenticatedUser, requireAdmin, assertOwnerOrAdmin)
  ├── convex/lib/hmac.ts       (Web Crypto HMAC-SHA256 + timingSafeEqual + replay window)
  ├── convex/tools.ts          (public minimized projection + authenticated CRUD)
  ├── convex/loans.ts          (borrow lifecycle + schedules outbound webhook actions)
  ├── convex/webhooks.ts       (outbound retry action + overdue query + idempotent ack)
  └── convex/http.ts           (inbound HTTP endpoints verified via HMAC-SHA256)
        ▲
        │  Bidirectional HMAC-SHA256 over `${timestamp}.${payload}`
        ▼
Self-Hosted n8n (Docker Compose)
  ├── 01 Request Notification  (Webhook -> HMAC verify -> minimal fields -> notify + retries)
  ├── 02 Overdue Reminders     (Daily 09:00 UTC -> signed GET -> remind -> idempotent POST ack)
  └── 03 Error Handler         (Error Trigger -> visible alert log; never fails silently)
```

### Outbound Flow (Borrow Request / Status Change)
1. Member calls `loans.requestBorrow`, `loans.respondToRequest`, or `loans.markReturned`.
2. Convex mutates loan state and immediately schedules `internal.webhooks.dispatchLoanEvent`.
3. The action constructs a minimal JSON payload (no secrets or full user records), signs `${timestamp}.${rawBody}` with `HMAC-SHA256`, and POSTs to n8n with up to **3 attempts** using `X-LendLoop-Timestamp`, `X-LendLoop-Signature: sha256=...`, and `X-Idempotency-Key`.
4. n8n validates the signature and 300-second replay window before sending the notification.
5. Success or failure is written to `automationEvents` so every loan reflects real automation status in the UI.

### Inbound Flow (Daily Overdue Reminders)
1. n8n triggers daily at `09:00 UTC`.
2. n8n signs `GET:/api/n8n/overdue-loans?date=YYYY-MM-DD` and fetches approved loans past `endDate` that have not already been reminded today.
3. For each loan, n8n dispatches a reminder and sends a signed `POST /api/n8n/overdue-ack` with deterministic `idempotencyKey = overdue:<loanId>:<YYYY-MM-DD>`.
4. Convex verifies the HMAC signature, checks the indexed `automationEvents.by_idempotency_key` table, ignores duplicates safely (`{ duplicate: true }`), and otherwise updates `lastReminderSentAt` and `reminderCount`.

---

## Repository Structure

```text
lendloop/
├── convex/
│   ├── auth.config.ts         # Clerk JWT issuer config for Convex
│   ├── http.ts                # Inbound HMAC-verified HTTP endpoints for n8n
│   ├── loans.ts               # Loan queries/mutations + outbound webhook scheduling
│   ├── schema.ts              # Tables & indexes (users, tools, loans, automationEvents)
│   ├── tools.ts               # Public minimal catalog + member CRUD + admin delete
│   ├── users.ts               # Server-side user sync, role resolution, Trusted Lender toggle
│   ├── webhooks.ts            # Outbound HMAC action, overdue query, idempotent ack mutation
│   └── lib/
│       ├── hmac.ts            # Web Crypto HMAC-SHA256 signing & constant-time verification
│       └── rbac.ts            # Reusable server-side RBAC guards
├── n8n/
│   └── workflows/
│       ├── request-notification.json
│       ├── overdue-reminders.json
│       └── error-workflow.json
├── scripts/
│   └── verify-hmac.mjs        # Standalone unit check for HMAC signing/tamper/replay/secret
├── src/
│   ├── app/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── sign-in/[[...sign-in]]/page.tsx
│   │   └── sign-up/[[...sign-up]]/page.tsx
│   ├── components/
│   │   ├── LendLoopClient.tsx # Handles demo preview fallback vs live Clerk+Convex views
│   │   ├── MemberDashboard.tsx# Browse, My listings, My requests, Incoming, Admin tabs
│   │   ├── Providers.tsx      # ClerkProvider + ConvexProviderWithClerk
│   │   └── PublicCatalog.tsx  # Unauthenticated read-only tool list
│   ├── lib/
│   │   └── convexApi.ts       # Runtime-safe Convex API references + category helpers
│   └── middleware.ts          # Clerk middleware
├── .env.example
├── .gitignore
├── docker-compose.yml
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── README.md
└── tsconfig.json
```

---

## Prerequisites
- **Node.js** 20+ (tested on Node 22)
- **npm** 10+
- **Docker Desktop** (for self-hosted n8n)
- Free **Clerk** account and **Convex** account (for live auth & database)

---

## Local Setup

### 1. Install dependencies & configure local env
```bash
npm install
cp .env.example .env.local
```
Also copy `.env.example` values into `.env` (or export them in your shell) for `docker compose`.

### 2. Configure Clerk
1. Create a Clerk application and copy `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` into `.env.local`.
2. In Clerk Dashboard -> **JWT Templates** -> create a template named **`convex`**.
3. Copy the template's **Issuer URL** (e.g. `https://YOUR-INSTANCE.clerk.accounts.dev`).

### 3. Configure & start Convex
```bash
npx convex dev
```
In a second terminal, set the backend environment variables on your Convex deployment:
```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN "https://YOUR-INSTANCE.clerk.accounts.dev"
npx convex env set N8N_REQUEST_WEBHOOK_URL "http://localhost:5678/webhook/lendloop-request"
npx convex env set N8N_WEBHOOK_SECRET "<32-byte-random-hex-secret>"
npx convex env set ADMIN_EMAILS "your-admin@example.com"
```
Copy your generated `NEXT_PUBLIC_CONVEX_URL` into `.env.local`.

### 4. Run self-hosted n8n
```bash
docker compose up -d
```
1. Open `http://localhost:5678` and sign in with your local `.env` credentials.
2. Import all 3 workflow files from `n8n/workflows/`:
   - `request-notification.json`
   - `overdue-reminders.json`
   - `error-workflow.json`
3. Open workflows **01** and **02** -> **Settings -> Error Workflow** -> select **`LendLoop - 03 Error Handler`**.
4. Activate all three workflows.

*Note: Zero secrets or credentials are committed in code or exported workflow JSON files. Workflows read `$env.LENDLOOP_WEBHOOK_SECRET` and `$env.CONVEX_HTTP_SITE_URL` from the container environment.*

### 5. Seed demo data (optional, recommended for testing)
```bash
npx convex run seed:seedDemoData
```
Loads 6 neighborhood tools, 2 demo neighbors, 1 pending incoming request, and 1 **overdue approved loan** (for testing n8n workflow `02` Overdue Reminders + idempotency). Because `seedDemoData` is an `internalMutation`, browser clients can never trigger it.

### 6. Run the Next.js app
```bash
npm run dev
```
Open `http://localhost:3000`.

---

## n8n Workflows & Security Contract

### Outbound Header Contract (Convex -> n8n)
| Header | Format | Purpose |
|---|---|---|
| `X-LendLoop-Timestamp` | Unix epoch seconds | Enforces 300-second replay window |
| `X-LendLoop-Signature` | `sha256=<hex>` | HMAC-SHA256 over `${timestamp}.${rawBody}` |
| `X-Idempotency-Key` | `loan:<loanId>:<event>` | Deduplicates retried deliveries |

### Inbound HTTP Endpoints (n8n -> Convex HTTP Site)
- `GET /api/n8n/overdue-loans?date=YYYY-MM-DD`
  - Signed message: `${timestamp}.GET:/api/n8n/overdue-loans?date=${date}`
  - Returns only overdue approved loans not already reminded on `date`.
- `POST /api/n8n/overdue-ack`
  - Signed message: `${timestamp}.${rawBody}`
  - Required body fields: `{ loanId, idempotencyKey, summary? }`
  - Returns `{ ok: true, duplicate: true }` on repeat calls without double-incrementing `reminderCount`.

### Swapping Mock Notifications for Real Delivery
Workflows **01** and **02** log structured notification payloads by default so evaluators can run everything without SMTP/Slack keys. Replace the final notification Code node with an **Email (SMTP/Resend/SES)**, **Slack**, or **Discord** node inside n8n.

---

## Environment Variables Reference

| Variable | Where Set | Purpose |
|---|---|---|
| `NEXT_PUBLIC_CONVEX_URL` | `.env.local` | Convex client endpoint |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `.env.local` | Clerk browser key |
| `CLERK_SECRET_KEY` | `.env.local` | Clerk server/middleware key |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex env | Clerk JWT template issuer |
| `N8N_REQUEST_WEBHOOK_URL` | Convex env | Target n8n webhook URL |
| `N8N_WEBHOOK_SECRET` | Convex env & `.env` | Shared HMAC-SHA256 secret (32+ random bytes) |
| `ADMIN_EMAILS` | Convex env | Comma-separated emails granted `admin` role |
| `CONVEX_HTTP_SITE_URL` | `.env` (Docker/n8n) | Base `*.convex.site` URL for inbound endpoints |
| `N8N_BASIC_AUTH_USER` / `PASSWORD` | `.env` (Docker/n8n) | Basic auth for local n8n UI |
| `N8N_ENCRYPTION_KEY` | `.env` (Docker/n8n) | Encrypts stored n8n credentials |

---

## Verification & Security Checks

Run locally without needing live cloud credentials:
```bash
npm run verify:hmac   # Verifies valid pass, tampered body reject, replay reject, wrong-secret reject
npm run typecheck     # TypeScript strict mode check (src/)
npm run build         # Next.js production build
```

> Note: `convex/` is excluded from root `tsconfig.json` until `npx convex dev` generates `convex/_generated/`. After connecting Convex, run `npx convex dev` to verify generated Convex server/API types end-to-end.

---

## Security & Data-Minimization Decisions
- **Public isolation:** `tools.listPublicCatalog` uses an explicit projection returning only `{ _id, name, category }` so owner identity and loan metadata never leak to unauthenticated clients.
- **No client-trusted authorization:** Every Convex query and mutation calls `getAuthenticatedUser`, `assertOwnerOrAdmin`, or `requireAdmin` directly on the backend.
- **Constant-time HMAC verification:** `convex/lib/hmac.ts` uses Web Crypto `HMAC-SHA256` and constant-time comparison (`timingSafeEqual`) to prevent timing leaks.
- **Replay protection:** Both directions reject requests whose `X-LendLoop-Timestamp` falls outside a 5-minute window.
- **Idempotency by design:** Deterministic keys (`overdue:<loanId>:<YYYY-MM-DD>`) indexed on `automationEvents.by_idempotency_key` make network retries safe.
- **Visible failures:** Failed outbound deliveries are recorded as `failed` in `automationEvents`; n8n execution failures trigger `error-workflow.json`.
- **Clean git hygiene:** `.gitignore` blocks `.env*`, `node_modules/`, `.next/`, and generated Convex artifacts.

---

## What I Would Change for Production
1. **Atomic date-overlap checks:** Enforce conflict detection inside `loans.requestBorrow` and `loans.respondToRequest` so two overlapping approved loans cannot be booked on the same tool.
2. **Real notification channels & DLQ:** Replace mock notification nodes with Resend/AWS SES + Slack/PagerDuty/Sentry on `error-workflow.json`, and persist permanently failed webhooks to a dead-letter table for manual replay.
3. **Secret rotation & rate limiting:** Support dual-secret grace windows (`N8N_WEBHOOK_SECRET_PREVIOUS`) for zero-downtime key rotation and apply rate limits on `/api/n8n/*` routes.
4. **Hardened n8n deployment:** Run n8n behind HTTPS/TLS with **PostgreSQL** instead of SQLite, store secrets in AWS Secrets Manager or Vault, and enable automated backups.
5. **Observability & auditability:** Correlate trace IDs across Convex actions and n8n runs using Datadog/Sentry, and expose admin-only audit exports.
6. **Automated CI & RBAC tests:** Add Vitest + `convex-test` suites covering every unauthorized/cross-tenant denial path, plus GitHub Actions CI (`typecheck`, `lint`, `build`, `verify:hmac`) and strict CSP headers.
7. **Full Clerk webhook sync:** Sync user deletions/email updates from Clerk via Svix-verified webhooks in addition to sign-in upsert.
