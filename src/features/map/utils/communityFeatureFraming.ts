import type View from 'ol/View';
import { getCenter, getHeight, getWidth, type Extent } from 'ol/extent';

import {
  COMMUNITY_FEATURE_FRAMING_DURATION_MS,
  COMMUNITY_FEATURE_FRAMING_MAX_ZOOM,
  COMMUNITY_FEATURE_FRAMING_PADDING,
} from '@/shared/constants/map';

/**
 * Frames on the map an object of a community layer, from the extent of its geometry.
 * A line or a surface fills the map: the map zooms in or out, whatever the zoom left by the object seen before.
 * A point has no size to fill the map with: the map only centers on it, at the same zoom.
 */
export function frameCommunityFeature(view: View, extent: Extent): void {
  if (getWidth(extent) === 0 && getHeight(extent) === 0) {
    view.animate({ center: getCenter(extent), duration: COMMUNITY_FEATURE_FRAMING_DURATION_MS });
    return;
  }

  view.fit(extent, {
    padding: [...COMMUNITY_FEATURE_FRAMING_PADDING],
    maxZoom: COMMUNITY_FEATURE_FRAMING_MAX_ZOOM,
    duration: COMMUNITY_FEATURE_FRAMING_DURATION_MS,
  });
}
