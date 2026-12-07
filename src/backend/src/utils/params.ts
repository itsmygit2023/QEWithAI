/**
 * Parses an optional query-string integer. Returns `fallback` when the value is
 * missing, or `null` when it is not a string number or falls outside [min, max].
 */
export function parseBoundedInt(
  raw: unknown,
  fallback: number,
  min: number,
  max: number
): number | null {
  if (raw === undefined || raw === '') return fallback;
  const value = typeof raw === 'string' ? parseInt(raw, 10) : NaN;
  return Number.isNaN(value) || value < min || value > max ? null : value;
}

/**
 * Parses an optional enum query param. Returns `fallback` when missing, or
 * `null` when the value is not one of `allowed`.
 */
export function parseEnum<T extends string>(
  raw: unknown,
  allowed: readonly T[],
  fallback: T
): T | null {
  if (raw === undefined || raw === '') return fallback;
  return typeof raw === 'string' && (allowed as readonly string[]).includes(raw) ? (raw as T) : null;
}

/** Parses an optional comma-separated query param into trimmed, non-empty items (empty list when missing). */
export function parseList(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

/** Parses an optional positive-number query param. `undefined` when missing, `null` when invalid. */
export function parsePositiveNumber(raw: unknown): number | undefined | null {
  if (raw === undefined || raw === '') return undefined;
  const value = typeof raw === 'string' ? Number(raw) : NaN;
  return Number.isFinite(value) && value > 0 ? value : null;
}
