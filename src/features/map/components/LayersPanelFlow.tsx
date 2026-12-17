import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CommunityLayer } from '@ign/mobile-core';
import type {
  LayerDisplayState,
  LayerGroupId,
  LayerGroupVisibility,
} from '@/features/map/types/layerGroups';
import { useLayerGroups } from '@/features/map/hooks/useLayerGroups';
import { LayersPanel } from '@/features/map/components/LayersPanel';
import { UserWmsLayerDialog } from '@/features/map/components/UserWmsLayerDialog';
import { LayerGroupDetailsPage } from '@/features/map/pages/LayerGroupDetails/LayerGroupDetailsPage';
import { Alert } from '@/shared/ui/Alert';
import type { RemoteWmsLayer } from '@/features/map/types/userWmsLayers';
import type {
  SignalementLayerState
} from '@/features/map/constants/signalementLayers.constants';

export interface LayersPanelFlowProps {
  isOpen: boolean;
  onClose: () => void;
  initialLayerGroupId?: LayerGroupId | null;
  initialLayerGroupRequestKey?: number;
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
  isLoading: boolean;
  draftReportsCount: number;
  onSetLayerVisibility?: (layerKey: string, visible: boolean) => void;
  onSetLayerOpacity?: (layerKey: string, opacity: number) => void;
  onSetLayerStyle?: (layerKey: string, styleId: string) => void;
  onSetGroupVisibility?: (groupId: LayerGroupId, visible: boolean) => void;
  onSetGroupOrder?: (orderedGroupIds: LayerGroupId[]) => void;
  onSetGroupLayerOrder?: (groupId: LayerGroupId, orderedLayerKeys: string[]) => void;
  onLoadRemoteWmsLayers?: (url: string) => Promise<RemoteWmsLayer[]>;
  onAddUserWmsLayer?: (layer: RemoteWmsLayer) => void;
  onRemoveUserWmsLayer?: (layerKey: string) => void;
  onSendGroupDirectContributions?: (groupId: LayerGroupId) => void;
  onEditLayer?: (layerKey: string) => void;
  onSendLayerDirectContributions?: (layerKey: string) => void;
  onResetLayerDirectContributions?: (layerKey: string) => void;
  onToggleLayerDirectContributionLock?: (layerKey: string, locked: boolean) => void;
}

export function LayersPanelFlow({
  isOpen,
  onClose,
  initialLayerGroupId = null,
  initialLayerGroupRequestKey = 0,
  layers,
  geoportailLayers,
  vectorLayers,
  groupVisibility,
  groupOrder,
  geoportailLayerState,
  signalementLayerState,
  pendingChangesCountByLayerKey,
  lockedByLayerKey,
  submittingByLayerKey,
  isLoading,
  draftReportsCount,
  onSetLayerVisibility,
  onSetLayerOpacity,
  onSetLayerStyle,
  onSetGroupVisibility,
  onSetGroupOrder,
  onSetGroupLayerOrder,
  onLoadRemoteWmsLayers,
  onAddUserWmsLayer,
  onRemoveUserWmsLayer,
  onSendGroupDirectContributions,
  onEditLayer,
  onSendLayerDirectContributions,
  onResetLayerDirectContributions,
  onToggleLayerDirectContributionLock,
}: LayersPanelFlowProps) {
  const { t } = useTranslation();
  const { layerGroups, layerGroupSummaries } = useLayerGroups({
    layers,
    geoportailLayers,
    vectorLayers,
    groupVisibility,
    groupOrder,
    geoportailLayerState,
    signalementLayerState,
    pendingChangesCountByLayerKey,
    lockedByLayerKey,
    submittingByLayerKey,
  });

  const [activeLayerGroupState, setActiveLayerGroupState] = useState<LayerGroupId | null>(null);
  const [isMesCartesInfoOpen, setIsMesCartesInfoOpen] = useState(false);
  const [isUserWmsDialogOpen, setIsUserWmsDialogOpen] = useState(false);
  const [
    dismissedInitialLayerGroupRequestKey,
    setDismissedInitialLayerGroupRequestKey,
  ] = useState<number | null>(null);
  const activeInitialLayerGroup =
    isOpen &&
      initialLayerGroupId !== null &&
      dismissedInitialLayerGroupRequestKey !== initialLayerGroupRequestKey
      ? initialLayerGroupId
      : null;
  const activeLayerGroup = activeInitialLayerGroup ?? activeLayerGroupState;
  const isLayerGroupOpen = isOpen && activeLayerGroup !== null;
  const isPanelOpen = isOpen && !isLayerGroupOpen;

  const selectedLayerGroup = useMemo(
    () => layerGroups.find((group) => group.id === activeLayerGroup) ?? null,
    [activeLayerGroup, layerGroups]
  );

  const handleOpenLayerGroup = (groupId: LayerGroupId) => {
    setDismissedInitialLayerGroupRequestKey(initialLayerGroupRequestKey);
    setActiveLayerGroupState(groupId);
  };

  const handleToggleGroupVisibility = (groupId: LayerGroupId) => {
    if (!onSetGroupVisibility) return;

    onSetGroupVisibility(groupId, !groupVisibility[groupId]);
  };

  const handleClosePanel = () => {
    onClose();
    setDismissedInitialLayerGroupRequestKey(initialLayerGroupRequestKey);
    setActiveLayerGroupState(null);
  };

  const handleCloseLayerGroup = () => {
    setDismissedInitialLayerGroupRequestKey(initialLayerGroupRequestKey);
    setActiveLayerGroupState(null);

    // if (activeInitialLayerGroup !== null) {
    onClose();
    // }
  };

  // Close the group details and show the list of layer groups again
  const handleBackToLayerGroups = () => {
    setDismissedInitialLayerGroupRequestKey(initialLayerGroupRequestKey);
    setActiveLayerGroupState(null);
  };

  const handleSendGroupDirectContributions = (groupId: LayerGroupId) => {
    // If the parent has a dedicated group level implementation to send direct contributions, prefer it
    if (onSendGroupDirectContributions) {
      onSendGroupDirectContributions(groupId)
      return
    }

    // Otherwise, fall back to the per layer action by submitting each eligible layer
    if (!onSendLayerDirectContributions) {
      return
    }

    const group = layerGroups.find((candidate) => candidate.id === groupId)
    if (!group) {
      return
    }

    const isSubmittingDirectContribution = group.items.some(
      (item) => item.directContribution?.isSubmitting === true
    )
    if (isSubmittingDirectContribution) {
      return
    }

    // filter layers that can submit direct contributions *and* have pending changes
    const layerKeys = group.items
      .filter((item) =>
        item.layerKey &&
        item.directContribution &&
        item.directContribution.editable &&
        !item.directContribution.locked &&
        item.directContribution.pendingChangesCount > 0
      )
      .map((item) => item.layerKey as string)

    void (async () => {
      // submit sequentially the pending changes for each layer
      for (const layerKey of layerKeys) {
        await Promise.resolve(onSendLayerDirectContributions(layerKey))
      }
    })()
  }

  return (
    <>
      <LayersPanel
        isOpen={isPanelOpen}
        onClose={handleClosePanel}
        groups={layerGroupSummaries}
        isLoading={isLoading}
        draftReportsCount={draftReportsCount}
        onOpenGroup={handleOpenLayerGroup}
        onToggleGroupVisibility={handleToggleGroupVisibility}
        onSetGroupOrder={onSetGroupOrder}
        onShowMesCartesInfo={() => setIsMesCartesInfoOpen(true)}
        onOpenMesCartesWmsDialog={() => setIsUserWmsDialogOpen(true)}
        onSendGroupDirectContributions={handleSendGroupDirectContributions}
      />
      <LayerGroupDetailsPage
        isOpen={isLayerGroupOpen && selectedLayerGroup !== null}
        onClose={handleCloseLayerGroup}
        onBack={handleBackToLayerGroups}
        group={selectedLayerGroup}
        isLoading={isLoading}
        groupVisible={selectedLayerGroup ? groupVisibility[selectedLayerGroup.id] : true}
        onSetLayerVisibility={onSetLayerVisibility}
        onSetLayerOpacity={onSetLayerOpacity}
        onSetLayerStyle={onSetLayerStyle}
        onSetGroupVisibility={onSetGroupVisibility}
        onSetGroupLayerOrder={onSetGroupLayerOrder}
        onRemoveLayer={onRemoveUserWmsLayer}
        onEditLayer={onEditLayer}
        onSendLayerDirectContributions={onSendLayerDirectContributions}
        onResetLayerDirectContributions={onResetLayerDirectContributions}
        onToggleLayerDirectContributionLock={onToggleLayerDirectContributionLock}
      />
      <Alert
        isOpen={isOpen && isMesCartesInfoOpen}
        onClose={() => setIsMesCartesInfoOpen(false)}
        title={t('layers.groups.mesCartes')}
        subtitle={t('layers.groups.mesCartesDescription')}
      />
      <UserWmsLayerDialog
        isOpen={isOpen && isUserWmsDialogOpen}
        onClose={() => setIsUserWmsDialogOpen(false)}
        onLoadRemoteWmsLayers={onLoadRemoteWmsLayers}
        onAddUserWmsLayer={onAddUserWmsLayer}
      />
    </>
  );
}
