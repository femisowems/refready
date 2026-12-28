// Shared form options: best-time dropdown + decline reason chips.
export const AVAILABILITY_OPTIONS = [
  "Morning", "Afternoon", "Evening", "Weekdays", "Weekends", "Any time",
] as const;
export const DECLINE_REASONS = [
  "Don't know them well enough", "Company policy", "Not comfortable",
  "No time", "Wrong person",
] as const;
/** Stored availability stays a plain string; non-preset values are custom. */
export function availabilitySelectValue(value: string | undefined | null): string {
  if (!value) return "";
  return (AVAILABILITY_OPTIONS as readonly string[]).includes(value) ? value : "Custom";
}
