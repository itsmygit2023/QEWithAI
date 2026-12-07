import { describe, it, expect } from 'vitest';
import { parseBoundedInt, parseEnum, parseList, parsePositiveNumber } from '../src/utils/params';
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

describe('parseEnum (FR-5)', () => {
  it('uses the fallback when missing or empty, accepts allowed, rejects others', () => {
    expect(parseEnum(undefined, ['a', 'b'] as const, 'a')).toBe('a');
    expect(parseEnum('', ['a', 'b'] as const, 'a')).toBe('a');
    expect(parseEnum('b', ['a', 'b'] as const, 'a')).toBe('b');
    expect(parseEnum('c', ['a', 'b'] as const, 'a')).toBeNull();
    expect(parseEnum(['a'], ['a', 'b'] as const, 'a')).toBeNull();
  });
});

describe('parsePositiveNumber (FR-5)', () => {
  it('returns undefined when missing, number when valid, null otherwise', () => {
    expect(parsePositiveNumber(undefined)).toBeUndefined();
    expect(parsePositiveNumber('99.5')).toBe(99.5);
    for (const bad of ['0', '-1', 'abc', 'Infinity']) expect(parsePositiveNumber(bad)).toBeNull();
  });
});

describe('parseList (FR-5 / QWAC-7)', () => {
  it('splits, trims and drops empties; empty for missing or non-string', () => {
    expect(parseList('WiFi, Pool,,')).toEqual(['WiFi', 'Pool']);
    expect(parseList('')).toEqual([]);
    expect(parseList(undefined)).toEqual([]);
    expect(parseList(['a'])).toEqual([]);
  });
});
