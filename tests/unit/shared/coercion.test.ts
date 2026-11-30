import { describe, expect, it } from 'vitest';

import {
  toBoolean,
  toNumber,
  toRawObject,
  toStringArrayFieldValue,
  toStringFieldValue,
} from '@/shared/utils/coercion';

describe('toNumber', () => {
  it('keeps numbers and reads numeric strings', () => {
    expect(toNumber(12)).toBe(12);
    expect(toNumber('12.5')).toBe(12.5);
  });

  it('returns undefined for anything that is not a finite number', () => {
    expect(toNumber('')).toBeUndefined();
    expect(toNumber('  ')).toBeUndefined();
    expect(toNumber('abc')).toBeUndefined();
    expect(toNumber(Number.NaN)).toBeUndefined();
    expect(toNumber(Number.POSITIVE_INFINITY)).toBeUndefined();
    expect(toNumber(null)).toBeUndefined();
  });
});

describe('toBoolean', () => {
  it('reads the true values sent by the API', () => {
    expect(toBoolean(true)).toBe(true);
    expect(toBoolean(1)).toBe(true);
    expect(toBoolean('1')).toBe(true);
    expect(toBoolean('true')).toBe(true);
  });

  it('reads the false values sent by the API', () => {
    expect(toBoolean(false)).toBe(false);
    expect(toBoolean(0)).toBe(false);
    expect(toBoolean('0')).toBe(false);
    expect(toBoolean('false')).toBe(false);
  });

  it('returns undefined for other values', () => {
    expect(toBoolean('yes')).toBeUndefined();
    expect(toBoolean(null)).toBeUndefined();
  });
});

describe('toRawObject', () => {
  it('returns objects and null for anything else', () => {
    expect(toRawObject({ id: 1 })).toEqual({ id: 1 });
    expect(toRawObject(null)).toBeNull();
    expect(toRawObject('text')).toBeNull();
  });
});

describe('toStringFieldValue', () => {
  it('turns strings, numbers and booleans into a form value', () => {
    expect(toStringFieldValue('Route')).toBe('Route');
    expect(toStringFieldValue(3)).toBe('3');
    expect(toStringFieldValue(false)).toBe('false');
  });

  it('returns an empty string for empty or complex values', () => {
    expect(toStringFieldValue(null)).toBe('');
    expect(toStringFieldValue(undefined)).toBe('');
    expect(toStringFieldValue({ id: 1 })).toBe('');
  });
});

describe('toStringArrayFieldValue', () => {
  it('turns every item into a string', () => {
    expect(toStringArrayFieldValue(['Route', 1, true])).toEqual(['Route', '1', 'true']);
  });

  it('wraps a single value in an array', () => {
    expect(toStringArrayFieldValue('Route')).toEqual(['Route']);
  });

  it('returns an empty array for empty values', () => {
    expect(toStringArrayFieldValue(null)).toEqual([]);
  });
});
