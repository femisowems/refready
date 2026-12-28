// Reference receipt + secure edit-link helpers. Pure, unit-tested.
import { countAnswers } from "./completion";

export const EDIT_TOKEN_PURPOSE = "referee_edit";
export const EDIT_TOKEN_DAYS = 30;

export interface ReceiptInput {
  candidate: string; employer: string; role: string;
  submittedAt?: Date | string | null; updatedAt?: Date | string | null;
  style?: string | null; answers?: string | null;
  wouldWorkAgain?: string | null;
  writtenStatement?: string | null; shareStatement?: boolean | null;
  privateFeedback?: string | null; sharePrivateFeedback?: boolean | null;
  preferredContact?: string | null; timezone?: string | null; availability?: string | null;
}
export function receiptSummaryLines(p: ReceiptInput): string[] {
  const lines: string[] = [];
  const when = p.updatedAt && p.submittedAt && +new Date(p.updatedAt) > +new Date(p.submittedAt) + 60000
    ? `Updated: ${new Date(p.updatedAt).toLocaleString()} (first submitted ${new Date(p.submittedAt).toLocaleString()})`
    : p.submittedAt ? `Submitted: ${new Date(p.submittedAt).toLocaleString()}` : "Submitted: just now";
  lines.push(when);
  lines.push(`Form: ${p.style === "written" ? "Short & written" : "Quick taps"} · ${countAnswers(p.answers)} answers`);
  if (p.wouldWorkAgain) lines.push(`Would work together again: ${p.wouldWorkAgain}`);
  lines.push(p.writtenStatement
    ? `Written statement: ${p.shareStatement ? "shared in the packet" : "kept out of the packet"}`
    : "Written statement: none added");
  if (p.privateFeedback)
    lines.push(p.sharePrivateFeedback
      ? "Private feedback: you allowed it in the packet"
      : "Private feedback: only the candidate sees it");
  const reach = [p.preferredContact === "email" ? "Email first" : p.preferredContact === "phone" ? "Phone first" : null,
    p.timezone, p.availability].filter(Boolean).join(" · ");
  if (reach) lines.push(`How they'll reach you: ${reach}`);
  return lines;
}
/** Edit saves must re-confirm the two required consents. */
export function editConsentError(consents: Record<string, boolean> | undefined | null): string | null {
  if (!consents?.be_reference || !consents?.share_contact)
    return "Consent to be a reference and share contact details is required to save changes. To withdraw instead, use the withdraw option.";
  return null;
}
export function isEditTokenPurpose(purpose: string): boolean { return purpose === EDIT_TOKEN_PURPOSE; }
