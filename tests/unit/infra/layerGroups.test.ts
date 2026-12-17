import { describe, expect, it } from 'vitest';
import Collection from 'ol/Collection';
import type Map from 'ol/Map';
import type BaseLayer from 'ol/layer/Base';
import LayerGroup from 'ol/layer/Group';
import VectorLayer from 'ol/layer/Vector';

import { applyLayerGroupOrder } from '@/infra/map/openlayers/layerGroups';

/**
 * Builds the layer list of the home map: the groups created with the map, then the layers added later on top of them.
 * An OpenLayers map needs a browser, and the tests run in Node: only its layer list is used.
 */
function createHomeMap(): { map: Map; mapLayers: Collection<BaseLayer> } {
  const mapLayers = new Collection<BaseLayer>([
    new LayerGroup({ properties: { name: 'geoportailGroup' } }),
    new LayerGroup({ properties: { name: 'cache' } }),
    new LayerGroup({ properties: { name: 'mesCartes' } }),
    new LayerGroup({ properties: { name: 'guichet' } }),
    new LayerGroup({ properties: { name: 'signalements' } }),
    new VectorLayer({ properties: { name: 'drawings' } }),
  ]);
  const map = { getLayers: () => mapLayers } as unknown as Map;

  return { map, mapLayers };
}

function getLayerNames(mapLayers: Collection<BaseLayer>): string[] {
  return mapLayers.getArray().map((layer) => layer.get('name'));
}

describe('applyLayerGroupOrder', () => {
  it('draws "Mes flux" above the guichet when the user puts it first', () => {
    const { map, mapLayers } = createHomeMap();

    applyLayerGroupOrder(map, ['signalements', 'mesCartes', 'guichet', 'geoservices']);

    // The last layer of the list is drawn on top.
    expect(getLayerNames(mapLayers)).toEqual([
      'geoportailGroup',
      'cache',
      'guichet',
      'mesCartes',
      'signalements',
      'drawings',
    ]);
  });

  it('moves the offline maps together with the background layers', () => {
    const { map, mapLayers } = createHomeMap();

    applyLayerGroupOrder(map, ['signalements', 'geoservices', 'guichet', 'mesCartes']);

    expect(getLayerNames(mapLayers)).toEqual([
      'mesCartes',
      'guichet',
      'geoportailGroup',
      'cache',
      'signalements',
      'drawings',
    ]);
  });

  it('leaves the map untouched when the groups are already in order', () => {
    const { map, mapLayers } = createHomeMap();
    let removedLayersCount = 0;
    mapLayers.on('remove', () => {
      removedLayersCount += 1;
    });

    applyLayerGroupOrder(map, ['signalements', 'guichet', 'mesCartes', 'geoservices']);

    expect(removedLayersCount).toBe(0);
  });
});
