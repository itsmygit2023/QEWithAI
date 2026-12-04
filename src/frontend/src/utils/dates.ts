const MS_PER_DAY = 86400000;

/** ISO calendar date (YYYY-MM-DD, UTC) `days` from now. */
export function isoDateFromToday(days = 0): string {
  return new Date(Date.now() + days * MS_PER_DAY).toISOString().split('T')[0];
}
