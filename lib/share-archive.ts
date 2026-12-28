// Archived share-link ids stored in packet.note JSON (schema-light).
export function archivedShareIds(note: string | null | undefined): string[] {
  if (!note) return [];
  try {
    const v = JSON.parse(note) as { archivedShareIds?: unknown };
    return Array.isArray(v.archivedShareIds) ? v.archivedShareIds.map(String) : [];
  } catch { return []; }
}
export function withArchivedShare(note: string | null | undefined, id: string, archived: boolean): string {
  let obj: Record<string, unknown> = {};
  try { obj = note ? JSON.parse(note) : {}; } catch { obj = { note }; }
  const ids = new Set(archivedShareIds(note));
  if (archived) ids.add(id); else ids.delete(id);
  return JSON.stringify({ ...obj, archivedShareIds: [...ids] });
}
