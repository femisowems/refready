// Edit window: edits lock 14 days after submit or once employer viewed.
export const EDIT_WINDOW_DAYS = 14;
export function editLockReason(submittedAt: Date | string | null | undefined,
  shareViewed: boolean, now = new Date()): string | null {
  if (shareViewed) return "The employer packet has been viewed, so edits are locked to keep the record stable. You can request an unlock, withdraw consent, or delete your submission.";
  if (submittedAt && now.getTime() - new Date(submittedAt).getTime() > EDIT_WINDOW_DAYS * 86400000)
    return `Edits lock ${EDIT_WINDOW_DAYS} days after submitting. You can request an unlock, withdraw consent, or delete your submission.`;
  return null;
}
export function viewerAllowed(recipientEmail: string | null | undefined,
  viewerEmail: string | null | undefined, attested: boolean): boolean {
  if (!attested || !viewerEmail) return false;
  if (recipientEmail) return recipientEmail.toLowerCase() === viewerEmail.toLowerCase();
  return true;
}
