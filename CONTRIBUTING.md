# Contributing to RefReady

Thanks for helping build consent-first reference packets. This guide covers
setup, workflow, and standards.

## Quick Setup

Prerequisites: Node.js 20+, npm, Docker (for local PostgreSQL) — or any
PostgreSQL 14+ you can point `DATABASE_URL` at.

```bash
git clone https://github.com/femisowems/refready.git
cd refready
cp .env.example .env        # set SESSION_SECRET; email can stay blank in dev
docker compose up -d        # local PostgreSQL on :5432
npm install
npx prisma migrate dev      # create tables
npm run db:seed             # fictional demo data (Jordan Ellis / Northwind)
npm run dev                 # http://localhost:3000
```

No Postmark token? Emails are logged to the server console and the login page
shows your magic link in dev. Demo sign-in: `jordan.ellis@example.com`.

## Branch & PR Workflow

- `main` is release-only and always deployable.
- `develop` is the integration branch.
- Branch from `develop` with a short-lived name: `feature/<slug>`,
  `fix/<slug>`, or `docs/<slug>` — one branch per PR.
- Open PRs **into `develop`**. Releases merge `develop` → `main`.
- Head branches are auto-deleted after merge. Never delete `main`/`develop`.
- Keep PRs focused; describe what changed, how you verified it, and any
  honest limitations (stubbed vs real).

## Commit Style

Conventional, imperative subject lines:

```
feat(referee): add fill-together booking slots
fix(packet): revoke share tokens when link is revoked
docs(readme): document Postmark webhook setup
```

Include the Copilot co-author trailer on commits (it is a free attribution
trailer — no Copilot subscription is required or used by this project):

```
Co-authored-by: Copilot <copilot@github.com>
```

## Testing

```bash
npm run typecheck   # TypeScript, strict
npm run lint        # ESLint (Next.js config)
npm test            # Vitest unit tests (domain/consent/token logic)
npm run build       # production build (runs prisma generate first)
npm run test:e2e    # Playwright smoke tests (app must be running + seeded)
```

CI runs typecheck, lint, unit tests, and build against a real PostgreSQL
service on every PR into `develop`/`main`. Add unit tests for consent/status
logic changes; add e2e coverage for new user-facing flows.

## Code Style & Principles

- TypeScript strict mode; validate all external input with Zod.
- Domain logic lives in `lib/` as framework-agnostic modules so it can be
  unit-tested and, if ever needed, extracted into a separate service.
- Solid colors only (Clearpath palette: deep teal `#0E7490`, mint `#2DD4BF`,
  pale tint `#E6F4F7`). No gradients, no glassmorphism.
- Phone-first, WCAG 2.2 AA target: labelled inputs, visible focus, 44px+
  targets, status never by colour alone, reduced-motion respect.
- Consent-first: scoped per employer/role, recorded, revocable. Private
  candidate feedback never enters an employer packet without explicit referee
  opt-in. Honest badges only — RefReady is not a background check.
- Secrets in environment variables only. Never commit `.env`, tokens, or real
  people's data. Sample data must be fictional.
- Free while in beta: no pricing/checkout code until pricing is revisited.

## Reporting Issues

Use GitHub Issues for bugs and feature requests. For security vulnerabilities,
follow [SECURITY.md](SECURITY.md) — never a public issue. Be kind:
[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) applies.

## License

By contributing, you agree your contributions are licensed under the
[MIT License](LICENSE).
