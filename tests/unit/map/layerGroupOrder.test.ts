import { describe, expect, it } from 'vitest';

import { normalizeLayerGroupOrder } from '@/features/map/utils/layerGroupOrder';

describe('normalizeLayerGroupOrder', () => {
  it('keeps the order chosen by the user', () => {
    const groupOrder = normalizeLayerGroupOrder(['signalements', 'mesCartes', 'geoservices', 'guichet']);

    expect(groupOrder).toEqual(['signalements', 'mesCartes', 'geoservices', 'guichet']);
  });

  it('gives the default order when nothing was saved', () => {
    expect(normalizeLayerGroupOrder(undefined)).toEqual(['signalements', 'guichet', 'mesCartes', 'geoservices']);
  });

  it('adds the groups missing from the saved order at the end, and ignores the unknown ones', () => {
    const groupOrder = normalizeLayerGroupOrder(['geoservices', 'removedGroup', 'mesCartes']);

    expect(groupOrder).toEqual(['signalements', 'geoservices', 'mesCartes', 'guichet']);
  });

  it('keeps "Signalements" on top of the other groups', () => {
    const groupOrder = normalizeLayerGroupOrder(['guichet', 'signalements', 'mesCartes', 'geoservices']);

    expect(groupOrder).toEqual(['signalements', 'guichet', 'mesCartes', 'geoservices']);
  });
});
