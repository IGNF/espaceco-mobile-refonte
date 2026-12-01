import { describe, expect, it } from 'vitest';
import type { CommunityLayer } from '@ign/mobile-core';
import VectorLayer from 'ol/layer/Vector';

import {
  applyCommunityLayerMetadata,
  getCommunityLayerKeyFromOlLayer,
} from '@/infra/map/openlayers/layerMetadata';

describe('applyCommunityLayerMetadata', () => {
  it('stores the key of the community layer on the OpenLayers layer', () => {
    const olLayer = new VectorLayer();
    const layer = { id: 7, title: 'Tronçons', table: { name: 'troncon_de_route' } } as unknown as CommunityLayer;

    applyCommunityLayerMetadata(olLayer, layer);

    expect(olLayer.get('communityLayerKey')).toBe('7::Tronçons::::troncon_de_route');
  });
});

describe('getCommunityLayerKeyFromOlLayer', () => {
  it('reads the key stored on the OpenLayers layer', () => {
    const olLayer = new VectorLayer();
    olLayer.set('communityLayerKey', '7::Tronçons::::troncon_de_route');

    const layerKey = getCommunityLayerKeyFromOlLayer(olLayer);

    expect(layerKey).toBe('7::Tronçons::::troncon_de_route');
  });

  it('returns undefined for a layer that is not a community layer', () => {
    // The report layers, for example, have no key.
    const withoutKey = new VectorLayer();
    const withEmptyKey = new VectorLayer();
    withEmptyKey.set('communityLayerKey', '');

    expect(getCommunityLayerKeyFromOlLayer(withoutKey)).toBeUndefined();
    expect(getCommunityLayerKeyFromOlLayer(withEmptyKey)).toBeUndefined();
  });
});
