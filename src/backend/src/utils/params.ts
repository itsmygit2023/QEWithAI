/**
 * Parses an optional query-string integer. Returns `fallback` when the value is
 * missing, or `null` when it is not a number or falls outside [min, max].
 */
export function parseBoundedInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number | null {
  const value = parseInt(raw || String(fallback), 10);
  return Number.isNaN(value) || value < min || value > max ? null : value;
}
