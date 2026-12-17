import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import type { CommunityLayer } from '@ign/mobile-core';

import { getCommunityLayerDirectContributionState } from '@/domain/community/directContribution';

import { useCommunity } from '@/features/community/hooks/useCommunity';
import type {
  LayerGroupDetails,
  LayerDisplayState,
  LayerGroupId,
  LayerGroupItem,
  LayerGroupVisibility,
  LayerGroupSummary,
} from '@/features/map/types/layerGroups';
import {
  mapLayerGroupsToSummaries,
  mapLayerToGroupItem,
} from '@/features/map/mappers/layerGroupMappers';
import {
  SIGNALEMENT_LAYER_DEFINITIONS,
  type SignalementLayerState,
  normalizeSignalementLayerOrder,
} from '@/features/map/constants/signalementLayers.constants';
import {
  DEFAULT_GEOPORTAIL_LAYERS,
  GEOPORTAIL_LAYER_TITLES,
  isDefaultGeoportailLayerName,
} from '@/shared/constants/map';
import { isUserWmsCommunityLayer } from '@/features/map/services/userWmsLayers';
import { filterMesCartesLayers } from '@/features/map/utils/layerCollections';
import { orderItemsByStringKey } from '@/features/map/utils/order';

interface UseLayerGroupsParams {
  layers: CommunityLayer[];
  geoportailLayers: CommunityLayer[];
  vectorLayers: CommunityLayer[];
  groupVisibility: LayerGroupVisibility;
  groupOrder: LayerGroupId[];
  geoportailLayerState: LayerDisplayState;
  signalementLayerState: SignalementLayerState;
  pendingChangesCountByLayerKey?: Record<string, number>;
  lockedByLayerKey?: Record<string, boolean>;
  submittingByLayerKey?: Record<string, boolean>;
}

function mapLayersToGroupItemsWithDirectContribution(
  layers: CommunityLayer[],
  defaultStyleLabel: string,
  pendingChangesCountByLayerKey: Record<string, number>,
  lockedByLayerKey: Record<string, boolean>,
  submittingByLayerKey: Record<string, boolean>
): LayerGroupItem[] {
  return layers.map((layer) => {
    const item = mapLayerToGroupItem(layer, defaultStyleLabel);
    const layerKey = item.layerKey;
    const rawPendingChangesCount =
      layerKey ? pendingChangesCountByLayerKey[layerKey] : undefined;
    const pendingChangesCount =
      typeof rawPendingChangesCount === 'number' && rawPendingChangesCount > 0
        ? Math.floor(rawPendingChangesCount)
        : 0;

    return {
      ...item,
      removable: isUserWmsCommunityLayer(layer),
      directContribution: getCommunityLayerDirectContributionState(layer, {
        pendingChangesCount,
        locked: layerKey ? lockedByLayerKey[layerKey] === true : false,
        isSubmitting: layerKey ? submittingByLayerKey[layerKey] === true : false,
      }),
    };
  });
}

export function useLayerGroups({
  layers,
  geoportailLayers,
  vectorLayers,
  groupVisibility,
  groupOrder,
  geoportailLayerState,
  signalementLayerState,
  pendingChangesCountByLayerKey = {},
  lockedByLayerKey = {},
  submittingByLayerKey = {},
}: UseLayerGroupsParams) {
  const { t } = useTranslation();
  const { activeCommunity } = useCommunity();

  const layerGroups = useMemo<LayerGroupDetails[]>(() => {
    const normalizedSignalementLayerOrder = normalizeSignalementLayerOrder(
      signalementLayerState.order
    );

    const signalementItems: LayerGroupItem[] = normalizedSignalementLayerOrder.map(
      (layerKey) => {
        const layerDefinition = SIGNALEMENT_LAYER_DEFINITIONS.find(
          (definition) => definition.key === layerKey
        );

        return {
          id: layerKey,
          layerKey,
          title: layerDefinition ? t(layerDefinition.titleKey) : layerKey,
          visible: signalementLayerState.visibility[layerKey],
          opacity: signalementLayerState.opacity[layerKey],
        };
      }
    );

    const guichetLayers = vectorLayers;
    const defaultStyleLabel = t('layers.groupDetails.defaultLayerStyle');
    const mesCartesLayers = filterMesCartesLayers(
      layers,
      geoportailLayers,
      vectorLayers
    );
    const defaultGeoportailItems: LayerGroupItem[] = DEFAULT_GEOPORTAIL_LAYERS.map(
      (layerName) => ({
        id: layerName,
        layerKey: layerName,
        title: GEOPORTAIL_LAYER_TITLES[layerName] ?? layerName,
        visible: geoportailLayerState.visibility[layerName] ?? false,
        opacity: geoportailLayerState.opacity[layerName] ?? 1,
      })
    );
    const extraGeoportailLayers = geoportailLayers.filter((layer) => {
      const layerName = layer.geoservice?.layers ?? '';
      return !isDefaultGeoportailLayerName(layerName);
    });

    const guichetTitle = activeCommunity?.name
      ? `${t('layers.groups.guichet')} ${activeCommunity.name}`
      : t('layers.groups.guichet');

    const groups: LayerGroupDetails[] = [
      {
        id: 'signalements',
        title: t('layers.groups.signalements'),
        items: signalementItems,
      },
      {
        id: 'guichet',
        title: guichetTitle,
        items: mapLayersToGroupItemsWithDirectContribution(
          guichetLayers,
          defaultStyleLabel,
          pendingChangesCountByLayerKey,
          lockedByLayerKey,
          submittingByLayerKey
        ),
      },
      {
        id: 'mesCartes',
        title: t('layers.groups.mesCartes'),
        items: mapLayersToGroupItemsWithDirectContribution(
          mesCartesLayers,
          defaultStyleLabel,
          pendingChangesCountByLayerKey,
          lockedByLayerKey,
          submittingByLayerKey
        ),
      },
      {
        id: 'geoservices',
        title: t('layers.groups.geoservices'),
        items: orderItemsByStringKey(
          [
            ...defaultGeoportailItems,
            ...mapLayersToGroupItemsWithDirectContribution(
              extraGeoportailLayers,
              defaultStyleLabel,
              pendingChangesCountByLayerKey,
              lockedByLayerKey,
              submittingByLayerKey
            ),
          ],
          (item) => item.id,
          geoportailLayerState.order
        ),
      },
    ];

    return orderItemsByStringKey(groups, (group) => group.id, groupOrder);
  }, [
    activeCommunity,
    geoportailLayerState,
    geoportailLayers,
    groupOrder,
    layers,
    lockedByLayerKey,
    pendingChangesCountByLayerKey,
    signalementLayerState,
    submittingByLayerKey,
    t,
    vectorLayers,
  ]);

  const layerGroupSummaries = useMemo<LayerGroupSummary[]>(
    () => mapLayerGroupsToSummaries(layerGroups, groupVisibility),
    [groupVisibility, layerGroups]
  );

  return {
    layerGroups,
    layerGroupSummaries,
  };
}
