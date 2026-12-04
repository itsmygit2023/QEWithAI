import { describe, it, expect, vi, afterEach } from 'vitest';
import { isoDateFromToday } from './dates';

describe('isoDateFromToday', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns today as YYYY-MM-DD by default and offsets by whole days', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-03-01T10:00:00Z'));
    expect(isoDateFromToday()).toBe('2027-03-01');
    expect(isoDateFromToday(7)).toBe('2027-03-08');
    expect(isoDateFromToday(14)).toBe('2027-03-15');
  });
});
