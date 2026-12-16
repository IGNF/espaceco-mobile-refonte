import { useEffect } from 'react';

import Feature from 'ol/Feature';
import type Geometry from 'ol/geom/Geometry';
import VectorLayer from 'ol/layer/Vector';
import type OlMap from 'ol/Map';
import VectorSource from 'ol/source/Vector';

import {
  COMMUNITY_FEATURE_HIGHLIGHT_LAYER_NAME,
  COMMUNITY_FEATURE_HIGHLIGHT_LAYER_TITLE,
  COMMUNITY_FEATURE_HIGHLIGHT_STYLE,
} from '@/features/map/constants/communityFeatureHighlight.constants';

/**
 * Highlights on the map the community layer object being consulted, until it is closed.
 * The highlight is drawn in its own layer, above the others: the object and the style of its layer stay as they are.
 */
export function useCommunityFeatureHighlight(
  map: OlMap | null,
  feature: Feature<Geometry> | null
): void {
  useEffect(() => {
    if (!map || !feature) return;

    const highlightLayer = new VectorLayer({
      source: new VectorSource<Feature<Geometry>>({
        features: [new Feature(feature.getGeometry())],
      }),
      style: COMMUNITY_FEATURE_HIGHLIGHT_STYLE,
      properties: {
        name: COMMUNITY_FEATURE_HIGHLIGHT_LAYER_NAME,
        title: COMMUNITY_FEATURE_HIGHLIGHT_LAYER_TITLE,
        displayInLayerSwitcher: false,
      },
      zIndex: Infinity,
    });
    map.addLayer(highlightLayer);

    return () => {
      map.removeLayer(highlightLayer);
    };
  }, [feature, map]);
}
