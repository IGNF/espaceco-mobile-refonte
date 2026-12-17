import { beforeAll, describe, expect, it, vi } from 'vitest';
import type LayerGroup from 'ol/layer/Group';

import type { CommunityLayer } from '@ign/mobile-core';

import {
  createGeoportailLayerGroup,
  getBackgroundLayerKey,
  refreshGeoportailLayerGroup,
  syncGeoportailLayerGroup,
} from '@/infra/map/openlayers/geoportailLayers';
import { getCommunityLayerKey } from '@/shared/utils/layerKey';

// Names of the IGN background layers in the Géoplateforme.
const PLAN_IGN = 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2';
const AERIAL_PHOTOS = 'ORTHOIMAGERY.ORTHOPHOTOS';
const IGN_MAPS = 'GEOGRAPHICALGRIDSYSTEMS.MAPS';

// A background layer chosen by the group, as the API sends it once enriched with its geoservice.
const groupBackgroundLayer = {
  id: 11,
  title: 'Plan IGN J+1',
  visible: true,
  opacity: 1,
  geoservice: {
    id: 501,
    title: 'Plan IGN J+1',
    type: 'WMTS',
    url: 'https://data.geopf.fr/wmts',
    layers: 'GEOGRAPHICALGRIDSYSTEMS.MAPS.BDUNI.J1',
    format: 'image/png',
  },
} as unknown as CommunityLayer;
const GROUP_BACKGROUND_LAYER_KEY = getCommunityLayerKey(groupBackgroundLayer);

// ol-ext reads "window" to build a Géoplateforme layer, and the tests run in Node, without a browser.
beforeAll(() => {
  vi.stubGlobal('window', {});
});

/**
 * Keys of the layers of the group, the first one at the bottom of the map.
 */
function getLayerKeys(group: LayerGroup): string[] {
  return group.getLayers().getArray().map(getBackgroundLayerKey);
}

describe('syncGeoportailLayerGroup', () => {
  it('draws the background layers of the group above the IGN ones when the user did not move any layer', () => {
    const group = createGeoportailLayerGroup();

    syncGeoportailLayerGroup(group, [groupBackgroundLayer], []);

    expect(getLayerKeys(group)).toEqual([PLAN_IGN, AERIAL_PHOTOS, IGN_MAPS, GROUP_BACKGROUND_LAYER_KEY]);
  });

  it('draws the layers in the order chosen by the user, mixing the IGN layers and the ones of the group', () => {
    const group = createGeoportailLayerGroup();

    syncGeoportailLayerGroup(group, [groupBackgroundLayer], [AERIAL_PHOTOS, GROUP_BACKGROUND_LAYER_KEY, PLAN_IGN, IGN_MAPS]);

    expect(getLayerKeys(group)).toEqual([AERIAL_PHOTOS, GROUP_BACKGROUND_LAYER_KEY, PLAN_IGN, IGN_MAPS]);
  });

  it('keeps the layers already on the map, and only updates their display', () => {
    const group = createGeoportailLayerGroup();
    syncGeoportailLayerGroup(group, [groupBackgroundLayer], []);
    const layers = group.getLayers().getArray().slice();

    syncGeoportailLayerGroup(group, [{ ...groupBackgroundLayer, opacity: 0.5 }], []);

    expect(group.getLayers().getArray()).toEqual(layers);
    expect(layers[3].getOpacity()).toBe(0.5);
  });

  it('removes a background layer that the group no longer lists, and keeps the IGN ones', () => {
    const group = createGeoportailLayerGroup();
    syncGeoportailLayerGroup(group, [groupBackgroundLayer], []);

    syncGeoportailLayerGroup(group, [], []);

    expect(getLayerKeys(group)).toEqual([PLAN_IGN, AERIAL_PHOTOS, IGN_MAPS]);
  });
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

  it('keeps the background layers of the group and the order chosen by the user', () => {
    const group = createGeoportailLayerGroup();
    syncGeoportailLayerGroup(group, [groupBackgroundLayer], [AERIAL_PHOTOS, GROUP_BACKGROUND_LAYER_KEY, PLAN_IGN, IGN_MAPS]);
    const groupLayer = group.getLayers().item(1);

    refreshGeoportailLayerGroup(group);

    expect(getLayerKeys(group)).toEqual([AERIAL_PHOTOS, GROUP_BACKGROUND_LAYER_KEY, PLAN_IGN, IGN_MAPS]);
    expect(group.getLayers().item(1)).toBe(groupLayer);
  });
});
