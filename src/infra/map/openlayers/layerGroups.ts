import type Feature from 'ol/Feature';
import type Geometry from 'ol/geom/Geometry';
import type Map from 'ol/Map';
import type LayerGroup from 'ol/layer/Group';
import VectorLayer from 'ol/layer/Vector';
import type VectorSource from 'ol/source/Vector';

import type { LayerGroupId } from '@/features/map/types/layerGroups';

/**
 * Returns one OpenLayers layer group by its configured name.
 */
export function findLayerGroupByName(
  map: Map,
  name: string
): LayerGroup | undefined {
  return map
    .getLayers()
    .getArray()
    .find((layer) => layer.get('name') === name) as LayerGroup | undefined;
}

/**
 * Names of the OpenLayers groups that draw each group of the "Mes couches" panel, from top to bottom.
 */
const MAP_LAYER_GROUP_NAMES: Record<LayerGroupId, string[]> = {
  // The reports are drawn above every other layer (zIndex Infinity), whatever the order of the groups.
  signalements: [],
  guichet: ['guichet'],
  mesCartes: ['mesCartes'],
  // The offline maps are shown only in offline mode, when the online background layers are hidden.
  geoservices: ['cache', 'geoportailGroup'],
};

/**
 * Draws the groups of the "Mes couches" panel in the given order, the first group on top of the map.
 * The groups are put back at the bottom of the map list: the layers added after them
 * (reports, drawings, highlight) stay on top.
 */
export function applyLayerGroupOrder(map: Map, groupOrder: LayerGroupId[]): void {
  // OpenLayers draws the layers of the map in the order of its list, the last one on top.
  const olGroups = groupOrder
    .flatMap((groupId) => MAP_LAYER_GROUP_NAMES[groupId])
    .map((name) => findLayerGroupByName(map, name)!)
    .reverse();
  const mapLayers = map.getLayers();

  const isAlreadyInOrder = olGroups.every((olGroup, index) => mapLayers.item(index) === olGroup);
  if (isAlreadyInOrder) {
    return;
  }

  for (const olGroup of olGroups) {
    mapLayers.remove(olGroup);
  }

  olGroups.forEach((olGroup, index) => {
    mapLayers.insertAt(index, olGroup);
  });
}

/**
 * Returns the sources of the visible vector layers of the "Mon guichet" group (WFS and collaborative tables).
 */
export function getVisibleGuichetVectorSources(map: Map): VectorSource<Feature<Geometry>>[] {
  return findLayerGroupByName(map, 'guichet')!
    .getLayers()
    .getArray()
    .filter((layer): layer is VectorLayer<VectorSource<Feature<Geometry>>> =>
      layer instanceof VectorLayer && layer.getVisible()
    )
    .map((layer) => layer.getSource()!);
}
