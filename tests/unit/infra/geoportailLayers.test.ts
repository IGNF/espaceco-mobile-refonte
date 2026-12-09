import { beforeAll, describe, expect, it, vi } from 'vitest';

import {
  createGeoportailLayerGroup,
  refreshGeoportailLayerGroup,
} from '@/infra/map/openlayers/geoportailLayers';

// ol-ext reads "window" to build a Géoplateforme layer, and the tests run in Node, without a browser.
beforeAll(() => {
  vi.stubGlobal('window', {});
});

describe('refreshGeoportailLayerGroup', () => {
  it('keeps the background layers chosen by the user when the layers are rebuilt', () => {
    const group = createGeoportailLayerGroup();
    const [planLayer, photosLayer] = group.getLayers().getArray();
    // The user hid "Plan IGN" and showed the aerial photos, half transparent.
    planLayer.setVisible(false);
    photosLayer.setVisible(true);
    photosLayer.setOpacity(0.5);

    refreshGeoportailLayerGroup(group);

    const [newPlanLayer, newPhotosLayer, newMapsLayer] = group.getLayers().getArray();
    expect(newPlanLayer).not.toBe(planLayer);
    expect(newPlanLayer.getVisible()).toBe(false);
    expect(newPhotosLayer.getVisible()).toBe(true);
    expect(newPhotosLayer.getOpacity()).toBe(0.5);
    expect(newMapsLayer.getVisible()).toBe(false);
  });
});
