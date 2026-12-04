import { describe, it, expect } from 'vitest';
import { parseBoundedInt } from '../src/utils/params';
import { countNights } from '../src/services/hotelSearch';

describe('parseBoundedInt', () => {
  it('uses the fallback when the value is missing or empty', () => {
    expect(parseBoundedInt(undefined, 1, 1, 9)).toBe(1);
    expect(parseBoundedInt('', 2, 1, 9)).toBe(2);
  });

  it('accepts values at the bounds', () => {
    expect(parseBoundedInt('1', 1, 1, 9)).toBe(1);
    expect(parseBoundedInt('9', 1, 1, 9)).toBe(9);
  });

  it.each(['0', '10', '-3', 'abc'])('returns null for %s', (raw) => {
    expect(parseBoundedInt(raw, 1, 1, 9)).toBeNull();
  });
});

describe('countNights', () => {
  it('counts whole nights between two dates', () => {
    expect(countNights('2027-03-01', '2027-03-05')).toBe(4);
  });

  it('defaults to 1 for missing, invalid, or non-positive ranges', () => {
    expect(countNights()).toBe(1);
    expect(countNights('2027-03-01')).toBe(1);
    expect(countNights('nope', '2027-03-05')).toBe(1);
    expect(countNights('2027-03-05', '2027-03-05')).toBe(1);
    expect(countNights('2027-03-05', '2027-03-01')).toBe(1);
  });
});
