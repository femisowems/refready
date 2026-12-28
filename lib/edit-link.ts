import { db } from "./db";
import { createToken, appUrl } from "./tokens";
import { sendEmail, templates } from "./email";
import { EDIT_TOKEN_PURPOSE, EDIT_TOKEN_DAYS, receiptSummaryLines, type ReceiptInput } from "./receipt";

/** Revoke any prior edit links, issue a fresh 30-day one, email the receipt. */
export async function issueEditLinkAndReceipt(opts: {
  refereeId: string; packetId: string; toEmail: string;
  candidate: string; employer: string; role: string;
  summary: ReceiptInput; updated?: boolean;
}): Promise<string> {
  await db.capabilityToken.updateMany({
    where: { refereeId: opts.refereeId, purpose: EDIT_TOKEN_PURPOSE, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  const raw = await createToken({ purpose: EDIT_TOKEN_PURPOSE, refereeId: opts.refereeId,
    packetId: opts.packetId, email: opts.toEmail, days: EDIT_TOKEN_DAYS });
  const link = appUrl(`/r/edit/${raw}`);
  const t = templates.referenceReceipt({ candidate: opts.candidate, employer: opts.employer,
    role: opts.role, link, summary: receiptSummaryLines(opts.summary), updated: opts.updated });
  await sendEmail({ to: opts.toEmail, subject: t.subject, text: t.text, html: t.html,
    template: opts.updated ? "reference_receipt_updated" : "reference_receipt", refereeId: opts.refereeId });
  return link;
}
