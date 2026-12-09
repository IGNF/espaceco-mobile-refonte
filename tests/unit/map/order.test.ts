import { describe, expect, it } from 'vitest';

import {
  areOrdersEqual,
  moveStringKey,
  orderItemsByStringKey,
  uniqueOrderedStrings,
} from '@/features/map/utils/order';

describe('uniqueOrderedStrings', () => {
  it('removes the duplicates and the empty values, keeping the first position of each value', () => {
    const values = uniqueOrderedStrings(['b', 'a', '', 'b', 'c', 'a']);

    expect(values).toEqual(['b', 'a', 'c']);
  });
});

describe('areOrdersEqual', () => {
  it('compares the values and their positions', () => {
    expect(areOrdersEqual(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(areOrdersEqual(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(areOrdersEqual(['a', 'b'], ['a', 'b', 'c'])).toBe(false);
  });
});

describe('orderItemsByStringKey', () => {
  it('puts the items in the order of the keys, then the items without a key in their own order', () => {
    const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];

    const orderedItems = orderItemsByStringKey(items, (item) => item.id, ['c', 'a']);

    expect(orderedItems).toEqual([{ id: 'c' }, { id: 'a' }, { id: 'b' }, { id: 'd' }]);
  });

  it('ignores the keys of items that no longer exist, and the repeated keys', () => {
    const items = [{ id: 'a' }, { id: 'b' }];

    const orderedItems = orderItemsByStringKey(items, (item) => item.id, ['removed', 'b', 'b', 'a']);

    expect(orderedItems).toEqual([{ id: 'b' }, { id: 'a' }]);
  });
});

describe('moveStringKey', () => {
  it('moves a key down to the target position', () => {
    const keys = moveStringKey(['a', 'b', 'c', 'd'], 'a', 2);

    expect(keys).toEqual(['b', 'c', 'a', 'd']);
  });

  it('moves a key up to the target position', () => {
    const keys = moveStringKey(['a', 'b', 'c', 'd'], 'd', 1);

    expect(keys).toEqual(['a', 'd', 'b', 'c']);
  });

  it('returns the same array when there is nothing to move', () => {
    // The same array lets React skip the update.
    const keys = ['a', 'b', 'c'];

    expect(moveStringKey(keys, 'b', 1)).toBe(keys);
    expect(moveStringKey(keys, 'unknown', 0)).toBe(keys);
  });

  it('does not change the array it receives', () => {
    const keys = ['a', 'b', 'c'];

    moveStringKey(keys, 'a', 2);

    expect(keys).toEqual(['a', 'b', 'c']);
  });
});
