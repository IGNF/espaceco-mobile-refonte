import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

import type Map from 'ol/Map';
import type BaseLayer from 'ol/layer/Base';
import type LayerGroup from 'ol/layer/Group';

import { CollabVectorLayer, type CommunityLayer } from '@ign/mobile-core';

import type { OfflineCommunityCache, OfflineMode } from '@/domain/offline/models';
import type {
  LayerDisplayState,
  LayerGroupId,
  LayerGroupVisibility,
} from '@/features/map/types/layerGroups';

import { collabApiClient } from '@/infra/api/collabApiClient';
import { applyLayerGroupOrder, findLayerGroupByName } from '@/infra/map/openlayers/layerGroups';
import { getCommunityLayerKeyFromOlLayer } from '@/infra/map/openlayers/layerMetadata';
import { createCommunityVectorLayer } from '@/infra/map/openlayers/vectorLayers';
import {
  isCommunityGeoportailLayer,
  isDefaultGeoportailOlLayer,
  syncGeoportailLayerGroup,
} from '@/infra/map/openlayers/geoportailLayers';
import { createCommunityWmsLayers, isCommunityWmsLayer } from '@/infra/map/openlayers/wmsLayers';

import { isDefaultGeoportailLayerName } from '@/shared/constants/map';
import { getCommunityLayerKey } from '@/shared/utils/layerKey';
import { clampNumber } from '@/shared/utils/number';

interface UseCommunityMapLayersResult {
  isVectorLayersLoading: boolean;
}

function syncLayerDisplayState(
  olLayer: BaseLayer,
  layer: CommunityLayer
): void {
  if (typeof layer.visible === 'boolean') {
    olLayer.setVisible(layer.visible);
  }

  if (typeof layer.opacity === 'number') {
    olLayer.setOpacity(layer.opacity);
  }
}

function syncLayerStyleState(olLayer: BaseLayer, layer: CommunityLayer): void {
  const table = layer.table;
  if (!table || !(olLayer instanceof CollabVectorLayer)) {
    return;
  }

  const runtimeTable = olLayer.getTable();

  if (!runtimeTable) {
    return;
  }

  const previousStyle = runtimeTable.style;
  runtimeTable.style = table.style;
  runtimeTable.styles = table.styles;

  if (previousStyle !== table.style) {
    olLayer.changed();
  }
}

function areSameOrderedLayers(
  currentLayers: BaseLayer[],
  desiredLayers: BaseLayer[]
): boolean {
  if (currentLayers.length !== desiredLayers.length) {
    return false;
  }

  return currentLayers.every(
    (layer, index) => layer === desiredLayers[index]
  );
}

function replaceLayerGroupContent(
  layerGroup: LayerGroup,
  orderedLayers: BaseLayer[]
): void {
  layerGroup.getLayers().clear();

  for (const layer of orderedLayers) {
    layerGroup.getLayers().push(layer);
  }
}

function syncLayerGroupDisplayInPlace(
  layerGroup: LayerGroup,
  orderedLayers: CommunityLayer[]
): boolean {
  const currentLayers = layerGroup.getLayers().getArray();
  if (currentLayers.length !== orderedLayers.length) {
    return false;
  }

  const canUpdateInPlace = currentLayers.every((layer, index) =>
    getCommunityLayerKeyFromOlLayer(layer) === getCommunityLayerKey(orderedLayers[index])
  );
  if (!canUpdateInPlace) {
    return false;
  }

  currentLayers.forEach((layer, index) => {
    syncLayerDisplayState(layer, orderedLayers[index]);
  });

  return true;
}

function syncDefaultGeoportailLayerGroup(
  layerGroup: LayerGroup,
  geoportailLayerState: LayerDisplayState,
  isGroupVisible: boolean
): void {
  for (const layer of layerGroup.getLayers().getArray().filter(isDefaultGeoportailOlLayer)) {
    const layerName = layer.get('geoportailLayerName') as string;
    layer.setVisible(isGroupVisible && geoportailLayerState.visibility[layerName]);
    layer.setOpacity(clampNumber(geoportailLayerState.opacity[layerName], 0, 1));
  }
}

function syncCommunityVectorLayerGroup(
  layerGroup: LayerGroup,
  vectorLayers: CommunityLayer[],
  isOfflineMode: boolean,
  isOnlineVectorCacheEnabled: boolean,
  activeCommunityCache: OfflineCommunityCache | null
): void {
  const existingLayersByKey = new globalThis.Map<string, BaseLayer>();

  for (const layer of layerGroup.getLayers().getArray()) {
    const layerKey = getCommunityLayerKeyFromOlLayer(layer);
    if (layerKey) {
      existingLayersByKey.set(layerKey, layer);
    }
  }

  const orderedLayers: BaseLayer[] = [];

  for (const communityLayer of vectorLayers) {
    const layerKey = getCommunityLayerKey(communityLayer);
    const offlineCacheLayer = activeCommunityCache?.layers.find(
      (cacheLayer) => cacheLayer.layerKey === layerKey
    );
    const desiredCacheNamespace = isOfflineMode
      ? offlineCacheLayer?.cacheNamespace
      : undefined;
    const desiredRuntimeMode = isOfflineMode ? 'offline' : 'online';
    const desiredOnlineVectorCacheEnabled = !isOfflineMode && isOnlineVectorCacheEnabled;
    let olLayer: BaseLayer | null | undefined = existingLayersByKey.get(layerKey);

    const canReuseLayer =
      olLayer &&
      olLayer.get('onlineVectorCacheEnabled') === desiredOnlineVectorCacheEnabled &&
      (!(olLayer instanceof CollabVectorLayer) ||
        (
          olLayer.get('offlineRuntimeMode') === desiredRuntimeMode &&
          (olLayer.get('offlineCacheNamespace') ?? null) === (desiredCacheNamespace ?? null)
        ));

    if (!canReuseLayer) {
      olLayer = createCommunityVectorLayer(
        communityLayer,
        collabApiClient,
        isOfflineMode,
        isOnlineVectorCacheEnabled,
        desiredCacheNamespace
      );
    }

    if (!olLayer) {
      continue;
    }

    syncLayerDisplayState(olLayer, communityLayer);
    syncLayerStyleState(olLayer, communityLayer);

    orderedLayers.push(olLayer);
  }

  const currentLayers = layerGroup.getLayers().getArray();

  if (!areSameOrderedLayers(currentLayers, orderedLayers)) {
    replaceLayerGroupContent(layerGroup, orderedLayers);
  }
}

/**
 * Syncs enriched community layers to the map's layer groups:
 * - Geoportail WMTS layers go into the "geoportailGroup" group, with the IGN background layers
 * - WMS layers of "Mes flux" go into the "mesCartes" group
 * - Vector layers (WFS + table-based) go into the "guichet" group
 * The groups are drawn in the order chosen in the "Mes couches" panel.
 */
export function useCommunityMapLayers(
  mapRef: RefObject<Map | null>,
  geoportailLayers: CommunityLayer[],
  geoportailLayerState: LayerDisplayState,
  groupVisibility: LayerGroupVisibility,
  groupOrder: LayerGroupId[],
  mesCartesLayers: CommunityLayer[],
  vectorLayers: CommunityLayer[],
  isMapReady: boolean,
  mode: OfflineMode,
  isOnlineVectorCacheEnabled: boolean,
  activeCommunityCache: OfflineCommunityCache | null
): UseCommunityMapLayersResult {
  // Kept here, not inside the effect that listens to the sources: that effect runs again each time
  // the layer list changes, and must not forget the loads already started (a source reports a start only once).
  const [loadingByLayerKey, setLoadingByLayerKey] = useState<Record<string, boolean>>({});
  const isOfflineMode = mode === 'offline';

  // A layer removed from the map while loading sends its "loadend" after its listeners are gone: forget it.
  const mountedLayerKeys = vectorLayers.map(getCommunityLayerKey);
  if (Object.keys(loadingByLayerKey).some((layerKey) => !mountedLayerKeys.includes(layerKey))) {
    setLoadingByLayerKey(
      Object.fromEntries(
        Object.entries(loadingByLayerKey).filter(([layerKey]) => mountedLayerKeys.includes(layerKey))
      )
    );
  }
  const isVectorLayersLoading = Object.values(loadingByLayerKey).some((isLoading) => isLoading);

  useEffect(() => {
    if (!isMapReady) return;

    const map = mapRef.current;
    if (!map) return;

    const geoportailGroup = findLayerGroupByName(map, 'geoportailGroup');
    if (!geoportailGroup) return;

    syncDefaultGeoportailLayerGroup(
      geoportailGroup,
      geoportailLayerState,
      groupVisibility.geoservices
    );
  }, [geoportailLayerState, groupVisibility.geoservices, isMapReady, mapRef]);

  useEffect(() => {
    if (!isMapReady) return;

    const map = mapRef.current;
    if (!map) return;

    const geoportailGroup = findLayerGroupByName(map, 'geoportailGroup');
    if (!geoportailGroup) return;

    // The group may also list an IGN background layer: the "Fonds de carte" panel and the map show the IGN one only.
    const groupBackgroundLayers = geoportailLayers
      .filter((layer) =>
        isCommunityGeoportailLayer(layer) && !isDefaultGeoportailLayerName(layer.geoservice!.layers)
      )
      .map((layer) => ({
        ...layer,
        visible: groupVisibility.geoservices && (layer.visible ?? true),
      }));

    syncGeoportailLayerGroup(geoportailGroup, groupBackgroundLayers, geoportailLayerState.order);
  }, [
    geoportailLayerState.order,
    geoportailLayers,
    groupVisibility.geoservices,
    isMapReady,
    mapRef,
  ]);

  useEffect(() => {
    if (!isMapReady) return;

    const map = mapRef.current;
    if (!map) return;

    const mesCartesGroup = findLayerGroupByName(map, 'mesCartes');
    if (!mesCartesGroup) return;

    const visibleMesCartesLayers = mesCartesLayers.map((layer) => ({
      ...layer,
      visible: groupVisibility.mesCartes && (layer.visible ?? true),
    }));

    if (syncLayerGroupDisplayInPlace(mesCartesGroup, visibleMesCartesLayers.filter(isCommunityWmsLayer))) {
      return;
    }

    replaceLayerGroupContent(mesCartesGroup, createCommunityWmsLayers(visibleMesCartesLayers));
  }, [
    groupVisibility.mesCartes,
    isMapReady,
    mapRef,
    mesCartesLayers,
  ]);

  useEffect(() => {
    if (!isMapReady) return;

    const map = mapRef.current;
    if (!map) return;

    applyLayerGroupOrder(map, groupOrder);
  }, [groupOrder, isMapReady, mapRef]);

  useEffect(() => {
    if (!isMapReady) return;

    const map = mapRef.current;
    if (!map) return;

    const guichet = findLayerGroupByName(map, 'guichet');
    if (!guichet) return;

    syncCommunityVectorLayerGroup(
      guichet,
      vectorLayers,
      isOfflineMode,
      isOnlineVectorCacheEnabled,
      activeCommunityCache
    );
    guichet.setVisible(groupVisibility.guichet);
  }, [activeCommunityCache, groupVisibility.guichet, isMapReady, isOfflineMode, isOnlineVectorCacheEnabled, mapRef, vectorLayers]);

  useEffect(() => {
    if (!isMapReady) return;

    const map = mapRef.current;
    if (!map) return;

    const guichet = findLayerGroupByName(map, 'guichet');
    if (!guichet) return;

    const cleanupTasks: Array<() => void> = [];
    const setLayerLoadingState = (layerKey: string, isLoading: boolean) => {
      setLoadingByLayerKey((current) =>
        current[layerKey] === isLoading ? current : { ...current, [layerKey]: isLoading }
      );
    };

    for (const layer of guichet.getLayers().getArray()) {
      const layerKey = getCommunityLayerKeyFromOlLayer(layer);

      /**
       * BaseLayer does not expose getSource() in its public type, but the mounted vector layers do.
       * Narrow it locally so we can subscribe to the load events used by the global map spinner.
       */
      const source = (
        layer as BaseLayer & {
          getSource?: () => {
            on(type: 'loadstart' | 'loadend', listener: (event: unknown) => void): void;
            un(type: 'loadstart' | 'loadend', listener: (event: unknown) => void): void;
          } | null | undefined;
        }
      ).getSource?.();

      if (!layerKey || !source) {
        continue;
      }

      const handleLoadStart = () => {
        setLayerLoadingState(layerKey, true);
      };

      // `remains` is the number of loads still running on the source after this one.
      const handleLoadEnd = (event: unknown) => {
        const remains = (event as { remains?: unknown } | undefined)?.remains;
        setLayerLoadingState(layerKey, typeof remains === 'number' ? remains > 0 : false);
      };

      source.on('loadstart', handleLoadStart);
      source.on('loadend', handleLoadEnd);
      cleanupTasks.push(() => {
        source.un('loadstart', handleLoadStart);
        source.un('loadend', handleLoadEnd);
      });
    }

    return () => {
      for (const cleanup of cleanupTasks) {
        cleanup();
      }
    };
  }, [isMapReady, mapRef, vectorLayers]);

  return {
    isVectorLayersLoading,
  };
}
