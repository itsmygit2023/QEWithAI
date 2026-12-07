export const MAX_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_PASSWORD_LENGTH = 72; // bcrypt only uses the first 72 bytes
export const MAX_PLACE_LENGTH = 100; // city, origin, destination

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates an optional plain-string input (rejects arrays/objects). Returns the string, `undefined` when
 * missing, or `null` when it is not a string or is longer than `maxLength`.
 */
export function optionalString(raw: unknown, maxLength: number): string | undefined | null {
  if (raw === undefined) return undefined;
  return typeof raw === 'string' && raw.length <= maxLength ? raw : null;
}

/** True for a real calendar date in YYYY-MM-DD form (rejects 2027-02-30). */
export function isIsoDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Like `optionalString` for a YYYY-MM-DD date: `''` counts as missing, a bad format gives `null`. */
export function optionalIsoDate(raw: unknown): string | undefined | null {
  const value = optionalString(raw, 10);
  if (value === null) return null;
  if (value === undefined || value === '') return undefined;
  return isIsoDate(value) ? value : null;
}
