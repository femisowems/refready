# Security Policy

## Supported Versions

RefReady is in beta. Security fixes are applied to the latest release on
`main` and the `develop` branch.

| Version | Supported |
| ------- | --------- |
| Latest `main` / `develop` | ✅ |
| Older tags | ❌ |

## Reporting a Vulnerability

**Please do not open a public GitHub issue for security vulnerabilities.**

Report privately through GitHub's private vulnerability reporting:
**Security tab → Report a vulnerability** on this repository. If that is not
available to you, contact the maintainer (Femi Sowemimo / StarterDev) through
GitHub directly.

Please include:

- A description of the issue and its impact
- Steps to reproduce (a proof of concept helps)
- The affected route, token type, or component, if known

You can expect an acknowledgement within a few days. Please give us a
reasonable window to fix the issue before any public disclosure.

## Security Design Notes

- Referee, employer, and share access uses hashed, scoped, expiring,
  revocable capability tokens. Raw tokens exist only in URLs/emails and are
  never stored.
- Candidate sessions are httpOnly cookies backed by hashed session tokens.
- Consent is scoped per employer/role and recorded with timestamps; private
  candidate feedback never enters an employer packet without explicit referee
  opt-in.
- Invite/auth endpoints are rate-limited. Inputs are validated with Zod.
- Secrets live in environment variables only — never commit `.env`.

## Scope

In scope: this repository's application code. Out of scope: third-party
services (Postmark, hosting), social engineering, and denial-of-service
testing against any hosted instance you do not own.
