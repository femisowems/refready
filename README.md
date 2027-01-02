<div align="center">

<img src="public/logo.png" alt="RefReady" width="320">

### References, ready before they ask.

**Collect consent, correct contact details, availability, and a backup reference — then share one expiring packet your employer can actually use.**

[![CI](https://github.com/femisowems/refready/actions/workflows/ci.yml/badge.svg)](https://github.com/femisowems/refready/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-15-black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6)
![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL-2D3748)
![License: MIT](https://img.shields.io/badge/License-MIT-0E7490)
![Status: beta](https://img.shields.io/badge/status-free%20while%20in%20beta-2DD4BF)

**Live: [refready.starterdev.com](https://refready.starterdev.com)** · Free while in beta — no card required.

<a href="https://refready.starterdev.com"><img src="docs/refready-walkthrough-short.gif" alt="RefReady walkthrough: build a reference packet with a backup, references choose how to respond confidentially, and the employer gets an expiring packet" width="640"></a>

</div>

---

Reference checks fail in boring, preventable ways, usually at offer stage under deadline: a reference who was named but never asked, a wrong number or dead email nobody notices, one person going quiet with no backup, and candidate, references, and People Ops each holding a different picture of what's done. RefReady fixes the readiness problem — one **packet** per employer and role, built around scoped consent, confirmed contact details, a consented backup, and honest shared status. It is not a background check, a public endorsement wall, or a score; labels say exactly what was confirmed.

## Features

**Candidate**
- Email magic-link sign-in (no password); dashboard with readiness (`1 of 2 ready`), checklist, and per-reference status
- Build a bench of primaries plus a backup; nudge quiet references, activate the backup in one tap
- Expiring, revocable share links (7/14/30 days) with view counts
- Self-request to a previous employer, with private feedback only the candidate sees
- Settings: accessibility (dark, large text, high contrast, reduced motion), consent receipts, JSON export, account deletion

**Your references — respond from a secure expiring link; sign-in only to manage their submission**
- Choose how to respond: **Quick taps** (~15 questions), **Short & written** (~5 questions), **fill it together on a call**, or **book the employer call** — about 5 minutes either way
- Confirm their own listing details (title, best email/phone, availability, timezone); switch form styles mid-way without losing answers; autosave
- Scoped consent (this employer, this role, this contact method) with typed signature; polite decline notifies the candidate

**Employer / People Ops**
- Ask a candidate for references with one link, or send on behalf of a new hire — candidate consents first, both sides see the same live status, including bounced/unreachable alerts
- Packet view: confirmed details with honest labels, consent scope, strengths, suggested call guide, expiry — expired/revoked links fail closed

**System**
- Hashed, scoped, expiring, revocable capability tokens for every non-account link; rate limiting; Zod validation
- Postmark email with console fallback for local dev; bounce webhook flags dead addresses immediately
- Phone-first UI, solid Clearpath colors (deep teal `#0E7490`, mint `#2DD4BF`), WCAG 2.2 AA target

## How it works

1. **Candidate** creates a packet (employer, role, count, deadline) and adds references — or an employer sends them a request link.
2. **Your references** open their link, confirm details, pick a response style, and give scoped consent. No password to respond; sign-in only to edit, withdraw, or delete afterwards.
3. **RefReady** tracks status (invited → opened → consented → completed, plus quiet/bounced/declined), nudges, and surfaces backup activation when someone stalls.
4. **Employer** receives one expiring packet link with who to call, what's confirmed, and a call guide. The candidate can revoke it anytime.

Private feedback from a previous employer never enters a packet unless they explicitly opt in, and reusing a bench always re-asks consent for the new employer — never silently re-shared.

## Install on macOS

Prefer a Mac app? RefReady for macOS is a lightweight wrapper around the live site, with persistent login — your account and packets stay online either way.

![Installing RefReady on macOS: open the DMG, drag RefReady to Applications, then right-click and choose Open on first launch](docs/refready-install.gif)

*Installer preview illustration.*

1. Download **[RefReady-1.0.0.dmg](https://github.com/femisowems/refready/releases/download/macos-v1.0.0/RefReady-1.0.0.dmg)** and open it.
2. Drag **RefReady** to **Applications**.
3. First launch: **right-click RefReady → Open** (unsigned beta build — no Apple Developer account yet; macOS remembers after once).

**Uninstall:** run **Uninstall RefReady.command** (included in the DMG, or download the [uninstaller zip](https://github.com/femisowems/refready/releases/download/macos-v1.0.0/RefReady-Uninstaller.zip)). It asks first, then removes the app plus its local preferences, caches and saved login. Your online account and packets are not deleted. App zip also available: [RefReady-macOS.zip](https://github.com/femisowems/refready/releases/download/macos-v1.0.0/RefReady-macOS.zip). Source in [`macos/`](macos/).

## Quick start

Prerequisites: Node.js 20+, Docker (or any PostgreSQL 14+).

```bash
git clone https://github.com/femisowems/refready.git
cd refready
cp .env.example .env        # set SESSION_SECRET: openssl rand -hex 32
docker compose up -d        # local PostgreSQL on :5432
npm install
npx prisma migrate dev      # create tables
npm run db:seed             # fictional demo data
npm run dev                 # http://localhost:3000
```

Sign in at `/login` as `jordan.ellis@example.com`. With no Postmark token set, the login page shows your magic link directly (dev only) and emails are logged to the server console. The seed creates a Northwind Health packet at **1 of 2 ready** — try nudging the quiet reference, activating the backup, and sharing the packet.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | PostgreSQL connection string |
| `APP_URL` | ✅ | Public base URL for email links, no trailing slash |
| `SESSION_SECRET` | ✅ | Long random string mixed into token/session hashing |
| `POSTMARK_SERVER_TOKEN` | — | Postmark token; blank = console email fallback (dev) |
| `POSTMARK_FROM_EMAIL` | — | From header for transactional email |
| `POSTMARK_WEBHOOK_SECRET` | — | Shared secret checked on the bounce webhook |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | — | Google sign-in OAuth client; redirect URI `<APP_URL>/api/auth/google/callback`. Button disabled until set |
| `ALLOW_DEV_MAGIC_LINK` | — | `true` reveals magic links outside production. Never in prod |

Secrets live in environment variables only; `.env` is gitignored.

## Tech stack

Next.js 15 (App Router) · React 19 · TypeScript strict · PostgreSQL 16 + Prisma 6 · Tailwind CSS 3 · Zod · Postmark · Vitest + Playwright · GitHub Actions CI.

One full-stack codebase serves the landing page, candidate app, referee/employer token links, and API; domain logic lives in framework-agnostic modules under `lib/`.

## Project structure

```text
app/            Landing, login, dashboard, packets, employer/People Ops flows,
                referee (/r/[token]), packet (/packet/[token]), settings, api/
components/     Logo, pills, packet preview, reference choice cards, preferences
lib/            domain.ts (status/consent rules), tokens, auth, email,
                questions, rate-limit, db
prisma/         schema.prisma + seed.ts (fictional demo data)
tests/ · e2e/   Vitest unit tests · Playwright smoke tests
```

## Testing

```bash
npm test            # Vitest: readiness, consent, private-feedback, tokens
npm run typecheck   # tsc --noEmit (strict)
npm run lint        # ESLint
npm run build       # prisma generate + next build
npm run test:e2e    # Playwright smoke (app running, seeded DB)
```

CI runs typecheck, lint, unit tests, and build against a PostgreSQL service on pushes and PRs to `main`/`develop`.

## Deployment

Production runs on **Vercel** at [refready.starterdev.com](https://refready.starterdev.com) (DNS via Cloudflare). Any Node host works: provision managed PostgreSQL (a Canadian region such as AWS `ca-central-1` is recommended for data residency), set the env vars above, run `npx prisma migrate deploy`, and serve behind HTTPS. Configure Postmark domain authentication (SPF/DKIM/DMARC) and point its bounce webhook at `POST /api/webhooks/postmark` before real users. Never seed demo data or enable dev magic links in production.

## Security & privacy

Candidates use single-use magic links and httpOnly session cookies; references and employers use capability tokens stored only as SHA-256 hashes, scoped by purpose and expiry, revocable anytime. Consent is scoped per employer/role and recorded as receipts; candidates can export or delete all their data. RefReady confirms contact + consent + availability — **not identity** — and is not a background check. See [SECURITY.md](SECURITY.md) to report vulnerabilities privately.

## Status & roadmap

**Working today:** everything under Features, plus the Postmark adapter, bounce handling, rate limiting, unit tests, and CI.

**Google sign-in is implemented** (authorization-code flow, verified email required) and activates when `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET` are set; until then the login page says so plainly and magic link works. **Not yet built, stated plainly:** automatic reminder scheduling (nudges are manual), SMS, calendar invites (.ics), payments (free while in beta by design), and identity verification. "RefReady" is a working name pending domain/trademark checks.

Roadmap: reminder scheduling with quiet hours · SMS nudges · calendar invites · work-email domain signals with honest labelling · French localization.

## Contributing

Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for setup, the branch/PR workflow (`feature/*`, `fix/*`, `docs/*` into `develop`; `main` is release-only), and commit style. This project follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE) © 2026 Femi Sowemimo / StarterDev.

Built by **StarterDev** — out of a real offer-stage reference scramble: an unreachable reference, a missing phone number, and no shared status.
