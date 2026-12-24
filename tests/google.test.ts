import { describe, it, expect } from "vitest";
import { buildGoogleAuthUrl, googleRedirectUri, isGoogleConfigured, parseGoogleProfile, statesMatch } from "@/lib/google";

const env = { APP_URL: "https://refready.starterdev.com/", GOOGLE_CLIENT_ID: "id123", GOOGLE_CLIENT_SECRET: "s" } as Record<string, string | undefined>;
describe("google oauth helpers", () => {
  it("builds auth url with scopes, state, redirect", () => {
    const u = new URL(buildGoogleAuthUrl("state-abc", env));
    expect(u.origin + u.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(u.searchParams.get("client_id")).toBe("id123");
    expect(u.searchParams.get("redirect_uri")).toBe("https://refready.starterdev.com/api/auth/google/callback");
    expect(u.searchParams.get("scope")).toBe("openid email profile");
    expect(u.searchParams.get("state")).toBe("state-abc");
    expect(u.searchParams.get("response_type")).toBe("code");
  });
  it("redirect uri trims trailing slash", () => {
    expect(googleRedirectUri(env)).toBe("https://refready.starterdev.com/api/auth/google/callback");
  });
  it("configured only with both env vars", () => {
    expect(isGoogleConfigured(env)).toBe(true);
    expect(isGoogleConfigured({ GOOGLE_CLIENT_ID: "x" } as Record<string, string | undefined>)).toBe(false);
    expect(isGoogleConfigured({} as Record<string, string | undefined>)).toBe(false);
  });
  it("state matching is exact", () => {
    expect(statesMatch("abc", "abc")).toBe(true);
    expect(statesMatch("abc", "abd")).toBe(false);
    expect(statesMatch("abc", null)).toBe(false);
    expect(statesMatch(undefined, "abc")).toBe(false);
  });
  it("profile requires verified email", () => {
    expect(parseGoogleProfile({ email: "A@Example.com", email_verified: true, name: "A" })).toEqual({ email: "a@example.com", name: "A" });
    expect(parseGoogleProfile({ email: "a@example.com", email_verified: false })).toBeNull();
    expect(parseGoogleProfile({ name: "A" })).toBeNull();
    expect(parseGoogleProfile(null)).toBeNull();
  });
});
