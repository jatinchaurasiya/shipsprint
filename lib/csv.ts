/**
 * RFC 4180 CSV cell formatter that neutralizes formula injection
 * (`=`, `+`, `-`, `@`, `\t`, `\r`) before quoting.
 */
export function sanitizeCsvCell(raw: string | null | undefined): string {
  const clean = String(raw ?? "").replace(/[\r\n\0]+/g, " ");
  const safe = /^[=+\-@\t\r]/.test(clean) ? `'${clean}` : clean;
  return `"${safe.replace(/"/g, '""')}"`;
}
