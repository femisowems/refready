// Archived share links: separate internal metadata records
// (EmailEvent template share_archived/share_restored, detail = shareId).
// Never stored in user-visible note fields.
export interface ArchiveEvent { template: string; detail: string | null; createdAt: Date | string }
export function archivedIdsFromEvents(events: ArchiveEvent[]): string[] {
  const latest = new Map<string, string>();
  for (const e of [...events].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)))
    if (e.detail) latest.set(e.detail, e.template);
  return [...latest.entries()].filter(([, t]) => t === "share_archived").map(([id]) => id);
}
/** Legacy JSON-in-note migration helpers (read-only, then cleared). */
export function legacyArchivedShareIds(note: string | null | undefined): string[] {
  if (!note) return [];
  try {
    const v = JSON.parse(note) as { archivedShareIds?: unknown };
    return Array.isArray(v.archivedShareIds) ? v.archivedShareIds.map(String) : [];
  } catch { return []; }
}
export function userNote(note: string | null | undefined): string | null {
  if (!note) return null;
  try {
    const v = JSON.parse(note) as Record<string, unknown>;
    if (v && typeof v === "object" && ("archivedShareIds" in v || "customQuestions" in v))
      return typeof v.note === "string" && v.note ? v.note : null;
    return note;
  } catch { return note; }
}
