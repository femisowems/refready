import { timingSafeEqual } from "node:crypto";

// Manual Google OAuth 2.0 authorization-code flow (no extra dependency).
// Pure helpers here so URL/state logic is unit-testable without network/DB.

export const GOOGLE_STATE_COOKIE = "refready_google_state";

export function isGoogleConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

export function googleRedirectUri(env: Record<string, string | undefined> = process.env): string {
  const base = (env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return `${base}/api/auth/google/callback`;
}

export function buildGoogleAuthUrl(state: string, env: Record<string, string | undefined> = process.env): string {
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: googleRedirectUri(env),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

export function statesMatch(expected: string | undefined, actual: string | null): boolean {
  if (!expected || !actual) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type GoogleProfile = { email: string; name?: string };

export function parseGoogleProfile(data: unknown): GoogleProfile | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (typeof d.email !== "string" || !d.email.includes("@")) return null;
  if (d.email_verified !== true) return null;
  return { email: d.email.toLowerCase(), name: typeof d.name === "string" ? d.name : undefined };
}
