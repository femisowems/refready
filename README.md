<div align="center">

# ✓ RefReady

### References, ready before they ask.

**Collect consent, correct contact details, availability, and a backup reference — then share one expiring packet your employer can actually use.**

[![CI](https://github.com/femisowems/refready/actions/workflows/ci.yml/badge.svg)](https://github.com/femisowems/refready/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748)
![License: MIT](https://img.shields.io/badge/License-MIT-0E7490)
![Status: beta](https://img.shields.io/badge/status-free%20while%20in%20beta-2DD4BF)

**Free while in beta — no card required.** No referee accounts. No public profiles. Consent-first, expiring links, honest status.

</div>

---

## Table of Contents

- [The Problem](#the-problem)
- [What RefReady Does](#what-refready-does)
- [Features by Role](#features-by-role)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Demo Data](#demo-data)
- [How Each Flow Works](#how-each-flow-works)
- [Routes](#routes)
- [Data Model](#data-model)
- [Auth & Token Security](#auth--token-security)
- [Consent & Privacy Model](#consent--privacy-model)
- [Email & Postmark Setup](#email--postmark-setup)
- [Testing](#testing)
- [Deployment](#deployment)
- [CI](#ci)
- [Branch & PR Workflow](#branch--pr-workflow)
- [Roadmap](#roadmap)
- [Honest Status: Real vs Stubbed](#honest-status-real-vs-stubbed)
- [Contributing](#contributing)
- [Security](#security)
- [Code of Conduct](#code-of-conduct)
- [License](#license)
- [Credits](#credits)

---

## The Problem

Reference checks fail in boring, preventable ways — usually at offer stage, under deadline:

1. **Named, but never asked.** A candidate lists a referee who never agreed, or agreed to a different role months ago.
2. **Wrong number, old email.** People Ops emails a dead address; nobody finds out until the deadline slips.
3. **One goes quiet.** A referee opens the invite, means to reply, and disappears. There is no backup, so the offer waits.
4. **No shared status.** The candidate, the referees, and People Ops each hold a different picture of what is done, pending, or unreachable — and the candidate ends up chasing everyone by text.

Employer-side reference-check tools are mature, but they are built for employers. Candidate "reference passport" tools collect endorsements. Neither owns the actual failure mode: **offer-stage reference readiness and rescue**, with the candidate's consent and visibility at the centre.

## What RefReady Does

RefReady turns the scramble into one **packet** per employer and role:

- The candidate builds a **bench**: primaries plus a consented **backup**.
- Each referee gets a secure, expiring link — **no account, no password** — and chooses how to respond:
  - **Quick taps** — ~15 tap/chip questions, about 5 minutes
  - **Short & written** — ~5 paragraph questions (dictation-friendly), about 5 minutes
  - **Fill it together on a call** — 15 minutes; the candidate types, the referee reviews and consents before submit
  - **Book the employer call** — skip the form, pick a slot
- Referees confirm their own listing details (name, title, company, best email/phone, availability, timezone) and give **scoped consent**: this employer, this role, this contact method, with an expiry.
- RefReady nudges politely, flags **bounced emails immediately**, derives "quiet" status, and lets the candidate **activate the backup** in one tap.
- The employer receives an **expiring, revocable packet link**: who to call, confirmed details, consent scope, strengths, and a suggested call guide. View counts are tracked; links can be revoked.
- **Private feedback** from a previous employer goes only to the candidate and never enters a packet unless the referee explicitly opts in.

**What RefReady is not:** not a background check, not a public endorsement wall, not a score. Badges say exactly what was confirmed ("work email", "phone confirmed", "consent on record") — never a single unexplained "Verified".

### One packet, four doors in

| Door | Who starts it | Route |
| --- | --- | --- |
| Candidate prepares ahead | Candidate | `/login` → `/packets/new` |
| Employer asks the candidate | People Ops | `/employer/new` |
| People Ops sends on behalf of a new hire | People Ops, candidate consents first | `/people-ops/new` |
| Ask a previous employer (reference + private feedback) | Candidate | `/self-request/new` |

## Features by Role

### Candidate

- Email magic-link sign-in (no password); 30-day httpOnly session cookie
- Dashboard of packets with readiness (`1 of 2 ready`), progress bar, deadline countdown, per-referee status pills
- Packet page: readiness checklist (consented primaries, phones confirmed, completions, backup ready, share link), activity timeline
- Add referees (primary/backup) with personal note; invite sent immediately
- Send nudges, activate backup (swaps with a quiet/bounced/declined primary), archive/restore referees
- Create expiring share links (7/14/30 days, optional backup visibility), see view counts and last-viewed, revoke links
- Self-request to a previous employer with candidate-only private feedback
- Settings: profile, accessibility (dark theme, large text, high contrast, reduced motion), consent receipts, JSON data export, account deletion

### Referee (no account)

- Secure token link; expired/invalid/declined/completed states handled explicitly
- Choice cards: fill it myself / fill it together / book the employer call / decline politely
- Two guided solo-form styles (Quick taps, Short & written), switchable mid-form without losing answers, autosave
- Confirm-don't-retype listing details, preferred contact, availability, timezone
- Optional written statement with explicit share/don't-share toggle
- Scoped consent checkboxes (none pre-checked), typed signature
- Booking with timezone-explicit slots for fill-together and employer calls

### Employer / People Ops

- Ask a candidate for references with one link (candidate, role, count, deadline, note)
- People Ops mode: send on behalf of a new hire, candidate consent first
- Live progress link: invited/opened/quiet/bounced/declined/consented/completed — the same status the candidate sees, including unreachable alerts
- Packet view: confirmed items with honest labels, consent scope and date, strengths, would-work-again, written statement (only if consented), suggested call guide, expiry banner
- Expired/revoked packet states

### System

- Hashed, scoped, expiring, revocable capability tokens for every non-account link
- Postmark transactional email with console fallback for local dev; bounce/complaint webhook marks referees bounced and alerts the candidate
- Rate limiting on auth/invite/referee endpoints; Zod validation on all inputs
- Email event log, activity timeline, consent receipts
- Phone-first UI, solid Clearpath colors (deep teal `#0E7490`, mint `#2DD4BF`, pale tint `#E6F4F7` — no gradients/glass), Sora + Public Sans, WCAG 2.2 AA target

## Screenshots

> Screenshots will be added from the running app. To see it now, run it locally (below) — the landing page includes a live packet preview with 1/2 → 2/2 navigation, and the seed creates the Northwind Health demo packet.

<!-- TODO: docs/screenshots/landing.png, dashboard.png, referee.png, packet.png -->

## Architecture

One Next.js full-stack codebase serves the landing page, candidate app, referee/employer token links, and API. Domain logic lives in framework-agnostic modules under `lib/` so it is unit-testable and could be extracted into a separate service later without a rewrite.

```mermaid
flowchart LR
  subgraph Clients
    C[Candidate browser]
    R[Referee phone - token link]
    E[Employer / People Ops - token link]
  end
  subgraph NextJS["Next.js app (TypeScript)"]
    UI[App Router pages + components]
    SA[Server Actions]
    API[Route Handlers /api]
    DOM[lib/ domain, tokens, auth, email]
  end
  DB[(PostgreSQL via Prisma)]
  PM[Postmark email + bounce webhook]
  C --> UI
  R --> UI
  E --> UI
  UI --> SA --> DOM
  UI --> API --> DOM
  DOM --> DB
  DOM --> PM
  PM -. bounce/complaint .-> API
```

Request flow examples:

- **Magic link:** `POST /api/auth/request` → hashed token row → email (or dev link) → `GET /api/auth/verify` → session cookie → `/dashboard`.
- **Referee submit:** `POST /api/referee/[token]` → token lookup by hash → response upsert → consent rows → referee `completed` → candidate notified.
- **Packet view:** `GET /packet/[token]` → share lookup → expiry/revoke check → view count increment → render only consented, non-private material.

## Tech Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 15 (App Router), React 19, TypeScript strict | One codebase for landing, app, token links, API |
| Database | PostgreSQL 16 + Prisma 6 | Schema-first models, migrations, Prisma Studio |
| Email | Postmark (adapter + console fallback) | Deliverability-first; bounce/complaint webhooks |
| UI | Tailwind CSS 3, Sora + Public Sans | Phone-first, solid-color Clearpath design system |
| Validation | Zod | Every external input, client and server |
| Auth | Email magic link + hashed session cookies | No passwords for candidates; no accounts for referees |
| Tokens | SHA-256 hashed capability tokens | Scoped, expiring, revocable; raw token only in URL |
| Tests | Vitest (unit), Playwright (e2e smoke) | Consent/status logic is unit-tested |
| CI | GitHub Actions + Postgres service | Typecheck, lint, tests, build on every PR |
| Local DB | Docker Compose (`postgres:16-alpine`) | One-command local database |

## Repository Structure

```text
refready/
├── app/
│   ├── page.tsx                  # Landing (packet preview, referee choices, FAQ)
│   ├── login/                    # Magic-link sign-in
│   ├── dashboard/                # Candidate packets overview
│   ├── packets/new/              # Create packet
│   ├── packets/[id]/             # Packet detail: referees, checklist, shares
│   ├── self-request/new/         # Previous-employer request + private feedback
│   ├── employer/new/             # Employer asks candidate
│   ├── people-ops/new/           # People Ops on behalf of new hire
│   ├── employer/request/[token]/ # Candidate consent landing + employer progress
│   ├── r/[token]/                # Referee experience (choice, forms, booking)
│   ├── packet/[token]/           # Employer packet view
│   ├── settings/                 # Profile, accessibility, export, delete
│   ├── actions.ts                # Server Actions (packets, invites, shares…)
│   ├── employer-actions.ts       # Candidate accepts employer request
│   └── api/
│       ├── auth/                 # request / verify / logout
│       ├── referee/[token]/      # Referee autosave/submit/decline/book
│       ├── export/               # JSON data export
│       ├── health/               # Health check
│       └── webhooks/postmark/    # Bounce/complaint webhook
├── components/                   # Logo, pills, packet preview, choice cards, prefs
├── lib/
│   ├── domain.ts                 # Statuses, readiness, consent rules (tested)
│   ├── tokens.ts                 # Capability token create/lookup (hashed)
│   ├── auth.ts                   # Session cookies
│   ├── email.ts                  # Postmark adapter + templates + console fallback
│   ├── questions.ts              # Quick taps (15) + Short & written (5) + call guide
│   ├── rate-limit.ts             # In-memory fixed-window limiter
│   └── db.ts                     # Prisma client singleton
├── prisma/
│   ├── schema.prisma             # Data model
│   └── seed.ts                   # Fictional demo data
├── tests/domain.test.ts          # Vitest unit tests
├── e2e/smoke.spec.ts             # Playwright smoke tests
├── .github/workflows/ci.yml      # CI pipeline
├── docker-compose.yml            # Local PostgreSQL
├── .env.example                  # Every environment variable, documented
├── README.md · CONTRIBUTING.md · CODE_OF_CONDUCT.md · SECURITY.md · LICENSE
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 20+ and npm
- Docker (for local PostgreSQL) — or any PostgreSQL 14+ instance

### 1. Clone and configure

```bash
git clone https://github.com/femisowems/refready.git
cd refready
cp .env.example .env
```

Edit `.env`: set `SESSION_SECRET` to a long random string
(`openssl rand -hex 32`). Email variables can stay blank for local dev.

### 2. Start PostgreSQL

```bash
docker compose up -d
```

This runs `postgres:16-alpine` on port 5432 with user/password/database all
`refready`, matching the default `DATABASE_URL` in `.env.example`.

### 3. Install, migrate, seed

```bash
npm install
npx prisma migrate dev     # create tables (first run names the migration)
npm run db:seed            # fictional demo data
```

### 4. Run

```bash
npm run dev                # http://localhost:3000
```

Sign in at `/login` with `jordan.ellis@example.com`. With no Postmark token
configured, the login page shows your magic link directly (dev only) and all
emails are logged to the server console.

### Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | `prisma generate` + production build |
| `npm start` | Serve the production build |
| `npm run typecheck` | TypeScript strict check |
| `npm run lint` | ESLint (Next.js config) |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright smoke tests (app must be running) |
| `npm run db:migrate` | Create/apply a dev migration |
| `npm run db:deploy` | Apply migrations in production |
| `npm run db:seed` | Seed fictional demo data |
| `npm run db:studio` | Prisma Studio data browser |

## Environment Variables

| Variable | Required | Default / example | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | ✅ | `postgresql://refready:refready@localhost:5432/refready?schema=public` | PostgreSQL connection string |
| `APP_URL` | ✅ | `http://localhost:3000` | Public base URL used in email links (no trailing slash) |
| `SESSION_SECRET` | ✅ | — | Secret mixed into token/session hashing. Long random string |
| `POSTMARK_SERVER_TOKEN` | — | blank | Postmark server token. Blank = console email fallback (dev) |
| `POSTMARK_FROM_EMAIL` | — | `RefReady <hello@example.com>` | From header for transactional email |
| `POSTMARK_WEBHOOK_SECRET` | — | blank | Shared secret checked on the bounce webhook header |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | — | blank | Reserved for Google OAuth — **not wired up yet** |
| `ALLOW_DEV_MAGIC_LINK` | — | blank | `true` reveals magic links in UI outside production. Never in prod |

Secrets live in environment variables only. `.env` is gitignored; never commit it.

## Demo Data

`npm run db:seed` creates fictional data only:

- **Candidate:** Jordan Ellis (`jordan.ellis@example.com`), Frontend Developer, Toronto
- **Packet:** Northwind Health — Senior Frontend Developer, 2 references, deadline in 5 days, **1 of 2 ready**
- **Priya Nair** (Primary #1, Engineering Manager, BrightCart) — completed, consented, phone confirmed, written statement shared
- **Daniel Okafor** (Primary #2, Product Lead, BrightCart) — quiet for 4 days, personal email, no phone yet
- **Sofia Ramirez** (Backup, Founder, Studio Norte) — consented, ready to activate

Try: nudge Daniel, activate Sofia, create a share link, open the packet as the employer, revoke the link.

## How Each Flow Works

### Candidate packet (prepare ahead)

1. Sign in via magic link → **New packet** (employer, role, count, deadline).
2. **Add referees** as primary/backup with a personal note. Invite email sends immediately (console-logged in dev).
3. Watch statuses move: invited → opened → consented/completed, or quiet/bounced/declined.
4. **Nudge** quiet referees; **activate the backup** if a primary stalls (slots swap).
5. When ready, **create a share link** (7/14/30 days, optional backup visibility). The raw link is shown once; only its hash is stored.
6. Track **view counts**, **revoke** anytime. Revoking kills the token immediately.

### Referee (token link, no account)

1. Opens `/r/[token]`. Invalid and expired links get explicit, friendly states.
2. Chooses: **fill it myself**, **fill it together on a call**, **book the employer call**, or **decline** (candidate is notified so the backup can activate).
3. Solo form: confirm listing details, then **Quick taps** (~15 questions) or **Short & written** (~5 questions) — switchable, autosaved, same packet fields either way.
4. Optional written statement with share toggle; scoped consent checkboxes; typed signature; submit.
5. Candidate is notified; referee status becomes `completed`; consent receipts are recorded.

### Employer asks candidate

1. People Ops fills `/employer/new` (employer, candidate, role, count, deadline, note).
2. Candidate receives one link; employer receives a live progress link.
3. Candidate **consents first**, then shares an existing bench (each referee re-confirms consent for this employer — never silently re-shared) or adds referees in ~2 minutes.
4. Both sides see identical live status, including bounced/unreachable alerts.
5. When the required count completes, the progress page shows the ready packet summary; the candidate can also send an expiring packet link.

### People Ops on behalf of a new hire

Same engine via `/people-ops/new`, framed for onboarding: candidate consent is captured before any referee is contacted, the candidate sees the same status People Ops sees, and backup activation is one tap when someone is unreachable.

### Self-request to a previous employer

1. Candidate creates a self-request packet at `/self-request/new` and adds their former manager.
2. The referee form includes a **private feedback** section visible only to the candidate.
3. Private feedback enters an employer packet **only** if the referee explicitly checks the opt-in. This rule is enforced in `lib/domain.ts` and unit-tested.

### Employer packet view

`/packet/[token]` shows: candidate and role, expiry, an honest "what this is / is not" box, each shown referee's confirmed details, labels (work/personal email, phone confirmed, consent on record), consent scope and date, strengths, would-work-again, written statement if consented, and a collapsible call guide. Expired/revoked links show a clear dead-end state.

## Routes

| Route | Who | Purpose |
| --- | --- | --- |
| `/` | Public | Landing, packet preview (1/2 → 2/2), referee choices, FAQ |
| `/login` | Candidate | Magic-link sign-in |
| `/dashboard` | Candidate | Packets overview |
| `/packets/new` | Candidate | Create packet |
| `/packets/[id]` | Candidate | Referees, checklist, nudges, backup, shares, activity |
| `/self-request/new` | Candidate | Previous-employer request + private feedback |
| `/employer/new` | Employer | Ask a candidate for references |
| `/people-ops/new` | People Ops | Send on behalf of a new hire |
| `/employer/request/[token]` | Candidate or employer | Consent landing / live progress (by token purpose) |
| `/r/[token]` | Referee | Choice cards, solo forms, booking, decline |
| `/packet/[token]` | Employer | Expiring packet view |
| `/settings` | Candidate | Profile, accessibility, consent receipts, export, delete |
| `POST /api/auth/request` | Public | Request magic link (rate-limited) |
| `GET /api/auth/verify` | Public | Consume magic link, start session |
| `POST /api/auth/logout` | Candidate | End session |
| `GET/POST /api/referee/[token]` | Referee | Load, autosave, submit, decline, book |
| `GET /api/export` | Candidate | JSON export of own data |
| `GET /api/health` | Public | Service + database + email mode |
| `POST /api/webhooks/postmark` | Postmark | Bounce/complaint handling |

## Data Model

Defined in `prisma/schema.prisma`. Status/kind fields are strings validated in `lib/domain.ts`, keeping migrations simple and the schema portable.

| Model | Purpose |
| --- | --- |
| `User` | Candidate account (email, name, headline, timezone) |
| `Session` | Hashed session tokens, 30-day expiry |
| `CapabilityToken` | Every magic/invite/share/employer link: purpose, SHA-256 hash, scope FKs, expiry, revoke/use stamps |
| `Packet` | One employer + role; kind (candidate/self_request/employer_request/people_ops), required count, deadline, status |
| `Referee` | Bench member: slot (primary/backup/archived), status, contact details, nudge tracking, decline reason |
| `Response` | Referee submission: style, answers JSON, confirmed listing details, statement + share toggles, private feedback + opt-in, signature |
| `Consent` | Scoped consent receipts: scope, employer, role, granted/revoked/expires |
| `ShareLink` | Employer packet link: recipient, backup visibility, view count, expiry, revoke |
| `EmployerRequest` | Employer/People-Ops request: parties, role, count, status, candidate consent time, linked packet |
| `Booking` | Fill-together / employer-call bookings with timezone |
| `EmailEvent` | Every send/bounce/complaint, provider and status |
| `Activity` | Packet timeline entries |

Referee status lifecycle: `invited → opened → consented → completed`, with `quiet` derived after 3 days of inactivity, and `bounced` / `declined` as explicit failure states that surface backup activation.

## Auth & Token Security

- **Candidates:** email magic links (30-minute, single-use) → httpOnly, SameSite=Lax session cookie (Secure in production), 30-day hashed session rows. Sign-out deletes the session row.
- **Referees/employers:** no accounts. Access is via **capability tokens**: 32 random bytes, base64url, stored only as SHA-256 hashes mixed with `SESSION_SECRET`, scoped by purpose and foreign keys, expiring (magic 30 min, invites/requests 21 days, shares 7–30 days, progress 30 days), and revocable.
- A token for one purpose cannot be used for another; expired/revoked/used states are checked on every request.
- Rate limits: magic-link requests (5/min/email), invites (10/hr/referee), employer requests (10/hr), referee API (60/min/token). The limiter is in-memory — swap for Redis in multi-instance production.
- All inputs validated with Zod; Prisma parameterizes queries; no secrets in the repo.

## Consent & Privacy Model

- Consent is **scoped**: separate grants to be a reference, share contact details, be contacted by the named employer, and optionally stay on the bench for future roles (with re-ask before any future share).
- Consent is recorded with employer, role, timestamp, and expiry, and shown to the candidate as receipts in Settings.
- Reuse never silently re-shares: sharing an existing bench sends fresh invites to re-confirm consent for the new employer.
- **Private feedback** (self-request flow) is candidate-only by default and enters a packet only on explicit referee opt-in — enforced in domain logic and covered by unit tests.
- Candidates can export all their data as JSON and delete their account (cascades to packets, referees, shares, sessions).
- Honest labelling: personal vs work email, phone confirmed or not, consent on record or pending. RefReady confirms contact + consent + availability — **not identity**, and it is **not a background check**. Employers must run their own process.
- Design targets: PIPEDA-conscious consent in Canada; candidate-controlled posture (not a third-party reporting agency); WCAG 2.2 AA accessibility. This is product design, not legal advice.

## Email & Postmark Setup

Email goes through `lib/email.ts`:

- **No `POSTMARK_SERVER_TOKEN`:** console fallback — messages are logged to the server console, recorded as `EmailEvent` rows with provider `console`, and the login page reveals magic links in dev. Perfect for local development; never enable dev link reveal in production.
- **With a token:** sends via the Postmark API (`POST https://api.postmarkapp.com/email`) from `POSTMARK_FROM_EMAIL`.

Templates: magic link, referee invite, reminder/nudge, bounced alert, referee completed / packet ready, employer request, booking confirmation.

Production checklist:

1. Verify your sending domain/subdomain in Postmark; publish SPF, DKIM, and DMARC records.
2. Set `POSTMARK_SERVER_TOKEN`, `POSTMARK_FROM_EMAIL`, and a real `APP_URL`.
3. Point Postmark bounce + spam-complaint webhooks at `POST /api/webhooks/postmark` and set `POSTMARK_WEBHOOK_SECRET` (sent as the `x-refready-webhook-secret` header via your webhook configuration/proxy).
4. Bounces mark the referee `bounced`, log an `EmailEvent`, and email the candidate immediately so they can fix the address or activate the backup.

## Testing

```bash
npm test            # Vitest: readiness, quiet derivation, checklist, consent
                    # activity, private-feedback opt-in, token hashing,
                    # rate limiting, personal-email labelling
npm run typecheck   # tsc --noEmit (strict)
npm run lint        # ESLint Next.js config
npm run build       # prisma generate + next build
npm run test:e2e    # Playwright smoke: landing + 1/2→2/2 preview, login, health
                    # (requires app running against a seeded database)
```

## Deployment

RefReady is a standard Next.js + PostgreSQL app; any Node host works.

1. Provision PostgreSQL (managed, with backups/point-in-time recovery). **Canadian region recommended** (e.g. AWS `ca-central-1` class) for data-residency posture.
2. Set production env vars: `DATABASE_URL`, `APP_URL` (https), `SESSION_SECRET`, Postmark vars. Leave `ALLOW_DEV_MAGIC_LINK` unset.
3. `npm ci && npx prisma migrate deploy && npm run build && npm start`
4. Put it behind HTTPS (session cookies are Secure in production).
5. Configure Postmark domain authentication + webhooks (above).
6. Add error monitoring with PII scrubbing (Sentry-class) before real users.
7. Reminder scheduling (automatic nudges) currently relies on manual nudges + status derivation; add a queue (Redis/BullMQ-class) or hosted cron before scaling — see Roadmap.

Staging/production separation is recommended; never seed demo data in production.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on pushes to `main`/`develop` and PRs into either:

- PostgreSQL 16 service container
- `npm ci` → `prisma validate` → `prisma generate`
- Typecheck → lint → unit tests → production build

## Branch & PR Workflow

- `main` — release-only, always deployable
- `develop` — integration branch
- Short-lived `feature/<slug>`, `fix/<slug>`, `docs/<slug>` branches from `develop`, one per PR, PRs into `develop`, head branches auto-deleted after merge
- Releases merge `develop` → `main`
- Commits carry the free attribution trailer `Co-authored-by: Copilot <copilot@github.com>` (no Copilot subscription is required or used)

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full guide.

## Roadmap

- [ ] Automatic reminder scheduling (queue/cron) with quiet-hours and cadence choices
- [ ] Google OAuth sign-in (env vars reserved; magic link is the supported path today)
- [ ] SMS nudges (Twilio, capped per packet) — phase 1.5
- [ ] Calendar invites (.ics) and one-tap reschedule for bookings
- [ ] Referee identity signals (work-email domain check) with honest labelling
- [ ] Recruiter/agency mode, referee-initiated endorsements, verification-only packets
- [ ] French localization; ATS integrations
- [ ] Pricing (deferred — free while in beta; referees/employers never pay to open a packet)
- [ ] Screenshots in this README; hosted demo

## Honest Status: Real vs Stubbed

**Real and working:** landing, magic-link auth, candidate dashboard/packets, referee invites and both solo-form styles with autosave/consent/submit, decline, fill-together and employer-call booking, nudges, backup activation, expiring/revocable share links with view counts, employer packet view, employer-asks-candidate and People Ops flows with candidate consent and live progress, self-request with private feedback, settings/accessibility/export/delete, Postmark adapter + bounce webhook, rate limiting, unit tests, CI.

**Stubbed / not yet built — stated plainly:**

- **Google OAuth:** not wired up. Env vars are reserved; the login page says so.
- **Email delivery:** real via Postmark when configured; console-logged otherwise. No domain is configured by default.
- **Automatic reminders:** nudges are manual today; "quiet" is derived from inactivity. No scheduler/queue yet.
- **SMS:** not implemented (phase 1.5).
- **Calendar invites:** bookings are stored and confirmed by email; no .ics/Google Calendar integration yet.
- **Payments:** none — free while in beta by design.
- **Identity verification:** contact + consent are confirmed, identity is not. The UI says so.
- **Name:** "RefReady" is a working name; domain/trademark checks are the maintainer's call before brand spend.

## Contributing

Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for setup, branch/PR workflow, commit style, testing, and code principles.

## Security

Please report vulnerabilities privately — see [SECURITY.md](SECURITY.md). Do not open public issues for security reports.

## Code of Conduct

This project follows the Contributor Covenant — see [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) © 2026 Femi Sowemimo / StarterDev.

## Credits

Built by **StarterDev**. RefReady grew out of a real offer-stage reference scramble: an unreachable referee, a missing phone number, and no shared status — the exact failure modes this product exists to prevent.
