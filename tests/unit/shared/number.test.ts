import { describe, expect, it } from 'vitest';

import {
  clampNumber,
  degreesToRadians,
  isNonNegativeFinite,
  parseDecimalInput,
  readFiniteNumber,
  readNonNegativeNumber,
  readPositiveInteger,
} from '@/shared/utils/number';

describe('clampNumber', () => {
  it('keeps the value between the limits', () => {
    expect(clampNumber(0.5, 0, 1)).toBe(0.5);
    expect(clampNumber(-2, 0, 1)).toBe(0);
    expect(clampNumber(3, 0, 1)).toBe(1);
  });

  it('returns the minimum for NaN', () => {
    expect(clampNumber(Number.NaN, 0, 1)).toBe(0);
  });
});

describe('readPositiveInteger', () => {
  it('reads positive integers, also sent as text', () => {
    expect(readPositiveInteger(5, 1)).toBe(5);
    expect(readPositiveInteger('12', 1)).toBe(12);
  });

  it('returns the fallback for zero, negative, decimal or invalid values', () => {
    expect(readPositiveInteger(0, 10)).toBe(10);
    expect(readPositiveInteger(-3, 10)).toBe(10);
    expect(readPositiveInteger(2.5, 10)).toBe(10);
    expect(readPositiveInteger('abc', 10)).toBe(10);
    expect(readPositiveInteger(undefined, 10)).toBe(10);
  });
});

describe('readNonNegativeNumber', () => {
  it('reads zero and positive numbers, also sent as text', () => {
    expect(readNonNegativeNumber(0, 5)).toBe(0);
    expect(readNonNegativeNumber('2.5', 5)).toBe(2.5);
  });

  it('returns the fallback for negative or invalid values', () => {
    expect(readNonNegativeNumber(-1, 5)).toBe(5);
    expect(readNonNegativeNumber('abc', 5)).toBe(5);
    expect(readNonNegativeNumber(null, 5)).toBe(5);
  });
});

describe('readFiniteNumber', () => {
  it('reads any finite number, negative ones included', () => {
    expect(readFiniteNumber(-3.5, 0)).toBe(-3.5);
    expect(readFiniteNumber('12', 0)).toBe(12);
  });

  it('returns the fallback for invalid values', () => {
    expect(readFiniteNumber('abc', 7)).toBe(7);
    expect(readFiniteNumber(Number.POSITIVE_INFINITY, 7)).toBe(7);
    expect(readFiniteNumber(undefined, 7)).toBe(7);
  });
});

describe('parseDecimalInput', () => {
  it('reads a decimal number typed with a comma or a dot', () => {
    // French keyboards type a comma as decimal separator.
    expect(parseDecimalInput('12,5')).toBe(12.5);
    expect(parseDecimalInput('12.5')).toBe(12.5);
    expect(parseDecimalInput('-0,75')).toBe(-0.75);
  });

  it('returns NaN for text that is not a number', () => {
    expect(parseDecimalInput('abc')).toBeNaN();
  });

  it('refuses an emptied field instead of reading 0', () => {
    expect(parseDecimalInput('')).toBeNaN();
    expect(parseDecimalInput('  ')).toBeNaN();
  });
});

describe('isNonNegativeFinite', () => {
  it('accepts zero and positive numbers only', () => {
    expect(isNonNegativeFinite(0)).toBe(true);
    expect(isNonNegativeFinite(4.2)).toBe(true);
    expect(isNonNegativeFinite(-1)).toBe(false);
    expect(isNonNegativeFinite(Number.NaN)).toBe(false);
    expect(isNonNegativeFinite(Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe('degreesToRadians', () => {
  it('converts degrees to radians', () => {
    expect(degreesToRadians(180)).toBe(Math.PI);
    expect(degreesToRadians(90)).toBe(Math.PI / 2);
  });
});
