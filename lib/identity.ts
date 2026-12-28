// Light identity signals — honest labels, no fake ID verification.
import { isPersonalEmail } from "./domain";
export function verificationLevel(email: string | null | undefined,
  company: string | null | undefined): string {
  if (!email) return "Email not confirmed";
  if (isPersonalEmail(email)) return "Personal email — identity not verified";
  const domain = email.split("@")[1]?.split(".")[0]?.toLowerCase() ?? "";
  const slug = (company ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
  if (domain && slug && (slug.includes(domain) || domain.includes(slug)))
    return "Work email · company domain match";
  return "Work email confirmed";
}
export function parseCustomQuestions(note: string | null | undefined): string[] {
  if (!note) return [];
  try {
    const v = JSON.parse(note) as { customQuestions?: unknown };
    return Array.isArray(v.customQuestions)
      ? v.customQuestions.map(String).filter(Boolean).slice(0, 3) : [];
  } catch { return []; }
}
export function csvCell(v: unknown): string {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}
