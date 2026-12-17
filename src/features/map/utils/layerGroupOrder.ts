import type { LayerGroupId } from '@/features/map/types/layerGroups';
import { orderItemsByStringKey } from '@/features/map/utils/order';
import { DEFAULT_LAYER_GROUP_ORDER } from '@/shared/constants/map';

/**
 * Returns the order of the groups of the "Mes couches" panel read from storage.
 * The groups keep their saved order, a group missing from it is added at the end,
 * and "Signalements" always stays first.
 */
export function normalizeLayerGroupOrder(value: unknown): LayerGroupId[] {
  const savedOrder = Array.isArray(value) ? value : [];
  const otherGroupIds = DEFAULT_LAYER_GROUP_ORDER.filter(
    (groupId) => groupId !== 'signalements'
  );

  return [
    'signalements',
    ...orderItemsByStringKey(otherGroupIds, (groupId) => groupId, savedOrder),
  ];
}
