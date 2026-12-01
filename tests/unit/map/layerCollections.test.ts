import { describe, expect, it } from 'vitest';
import type { CommunityLayer } from '@ign/mobile-core';

import { filterMesCartesLayers, uniqueCommunityLayersByKey } from '@/features/map/utils/layerCollections';

function layerWith(values: Record<string, unknown>): CommunityLayer {
  return { id: 1, title: 'Routes', ...values } as unknown as CommunityLayer;
}

describe('uniqueCommunityLayersByKey', () => {
  it('keeps the first layer with the same id, title, geoservice layer and table', () => {
    const first = layerWith({ table: { name: 'troncon_de_route' }, opacity: 1 });
    const copy = layerWith({ table: { name: 'troncon_de_route' }, opacity: 0.5 });

    const layers = uniqueCommunityLayersByKey([first, copy]);

    expect(layers).toEqual([first]);
  });

  it('keeps two layers with the same id when their table differs', () => {
    const roads = layerWith({ table: { name: 'troncon_de_route' } });
    const buildings = layerWith({ table: { name: 'batiment' } });

    const layers = uniqueCommunityLayersByKey([roads, buildings]);

    expect(layers).toEqual([roads, buildings]);
  });
});

describe('filterMesCartesLayers', () => {
  it('removes the Géoportail layers, the vector layers and the duplicates', () => {
    const planIgn = layerWith({ id: 1, title: 'Plan IGN' });
    const roads = layerWith({ id: 2, title: 'Routes' });
    const myMap = layerWith({ id: 3, title: 'Ma carte' });
    const myMapCopy = layerWith({ id: 3, title: 'Ma carte' });

    const layers = filterMesCartesLayers([planIgn, roads, myMap, myMapCopy], [planIgn], [roads]);

    expect(layers).toEqual([myMap]);
  });
});
