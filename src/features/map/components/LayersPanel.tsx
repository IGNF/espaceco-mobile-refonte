import { useTranslation } from 'react-i18next';
import { DragDropProvider } from '@dnd-kit/react';
import { SlideUpPage } from '@/shared/ui/SlideUpPage';
import type { LayerGroupId, LayerGroupSummary } from '@/features/map/types/layerGroups';
import { LayersPanelSortableGroupItem } from '@/features/map/components/LayersPanelSortableGroupItem';
import { moveStringKey } from '@/features/map/utils/order';
import { Badge } from '@/shared/ui/Badge';
import { Loading } from '@/shared/ui/Loading/Loading';
import styles from './LayersPanel.module.css';

import IconEye from '@/shared/assets/icons/icon-eye.svg?react';
import IconEyeOff from '@/shared/assets/icons/icon-access.svg?react';
import IconArrowRight from '@/shared/assets/icons/icon-angle-right.svg?react';
import IconSend from '@/shared/assets/icons/icon-send.svg?react';
import IconInfo from '@/shared/assets/icons/icon-info.svg?react';
import IconDownload from '@/shared/assets/icons/icon-download.svg?react';
import { PageHeader } from '@/shared/ui/PageHeader';

export interface LayersPanelProps {
  isOpen: boolean;
  onClose: () => void;
  groups: LayerGroupSummary[];
  isLoading: boolean;
  draftReportsCount: number;
  onOpenGroup: (groupId: LayerGroupId) => void;
  onToggleGroupVisibility: (groupId: LayerGroupId) => void;
  // Receives the new order of the groups, the first one on top of the map.
  onSetGroupOrder?: (orderedGroupIds: LayerGroupId[]) => void;
  onShowMesCartesInfo?: () => void;
  onOpenMesCartesWmsDialog?: () => void;
  onSendGroupDirectContributions?: (groupId: LayerGroupId) => void;
}

export function LayersPanel({
  isOpen,
  onClose,
  groups,
  isLoading,
  draftReportsCount,
  onOpenGroup,
  onToggleGroupVisibility,
  onSetGroupOrder,
  onShowMesCartesInfo,
  onOpenMesCartesWmsDialog,
  onSendGroupDirectContributions,
}: LayersPanelProps) {
  const { t } = useTranslation();
  const sendDirectContributionsLabel = t('layers.groups.sendDirectContributions');
  const mesCartesInfoLabel = t('layers.groups.mesCartesInfo');
  const mesCartesDownloadLabel = t('layers.groups.mesCartesDownload');
  const reorderGroupLabel = t('layers.groups.reorderGroup');

  // Moves the dragged group to the place of the group under the finger.
  const reorderGroups = (
    sourceId: string | number | null | undefined,
    targetId: string | number | null | undefined
  ) => {
    const groupIds = groups.map((group) => group.id);
    const sourceIndex = groupIds.findIndex((groupId) => groupId === sourceId);
    const targetIndex = groupIds.findIndex((groupId) => groupId === targetId);

    if (!onSetGroupOrder || sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) {
      return;
    }

    onSetGroupOrder(moveStringKey(groupIds, groupIds[sourceIndex], targetIndex));
  };

  return (
    <SlideUpPage
      isOpen={isOpen}
      onClose={onClose}
      presentation="sheet"
    >
        <PageHeader title={t('layers.title')} onClose={onClose} />
        <div className={styles.content}>
          {isLoading ? (
            <p className={styles.loading}>{t('layers.loading')}</p>
          ) : groups.length === 0 ? (
            <p className={styles.empty}>{t('layers.empty')}</p>
          ) : (
            <DragDropProvider
              onDragOver={(event) =>
                reorderGroups(event.operation.source?.id, event.operation.target?.id)
              }
              onDragEnd={(event) =>
                reorderGroups(event.operation.source?.id, event.operation.target?.id)
              }
            >
              <ul className={styles.groupList}>
                {groups.map((group, index) => {
                  const isSubmittingDirectContribution =
                    group.directContribution?.isSubmitting === true;
                  // "Signalements" stays on top of the map: its group cannot move.
                  const canReorder =
                    group.id !== 'signalements' &&
                    onSetGroupOrder !== undefined &&
                    !isSubmittingDirectContribution;

                  return (
                    <LayersPanelSortableGroupItem
                      key={group.id}
                      groupId={group.id}
                      index={index}
                      canReorder={canReorder}
                      reorderGroupLabel={`${reorderGroupLabel}: ${group.title}`}
                    >
                      <button
                        type='button'
                        className={styles.groupVisibilityButton}
                        onClick={() => onToggleGroupVisibility(group.id)}
                        disabled={!group.canToggle || isSubmittingDirectContribution}
                        aria-label={
                          group.visible
                            ? t('layers.groups.hideGroup')
                            : t('layers.groups.showGroup')
                        }
                      >
                        {group.visible ? (
                          <IconEye className={styles.groupVisibilityIcon} />
                        ) : (
                          <IconEyeOff className={styles.groupVisibilityIcon} />
                        )}
                      </button>
                      <button
                        type='button'
                        className={styles.groupButton}
                        onClick={() => onOpenGroup(group.id)}
                        disabled={isSubmittingDirectContribution}
                        aria-label={group.title}
                      >
                        <span className={styles.groupTitle}>
                          <span className={styles.groupTitleText}>{group.title}</span>
                          {group.id === 'signalements' && draftReportsCount > 0 && (
                            <Badge>{draftReportsCount}</Badge>
                          )}
                        </span>
                        <span className={styles.groupMeta}>
                          <span className={styles.groupCount}>{group.count}</span>
                          <IconArrowRight className={styles.groupArrowIcon} />
                        </span>
                      </button>
                      {group.id === 'mesCartes' && (
                        <>
                          <button
                            type='button'
                            className={styles.groupActionButton}
                            onClick={onShowMesCartesInfo}
                            disabled={!onShowMesCartesInfo || isSubmittingDirectContribution}
                            aria-label={mesCartesInfoLabel}
                          >
                            <IconInfo className={styles.groupActionIcon} />
                          </button>
                          <button
                            type='button'
                            className={styles.groupActionButton}
                            onClick={onOpenMesCartesWmsDialog}
                            disabled={!onOpenMesCartesWmsDialog || isSubmittingDirectContribution}
                            aria-label={mesCartesDownloadLabel}
                          >
                            <IconDownload className={styles.groupActionIcon} />
                          </button>
                        </>
                      )}
                      {group.directContribution && (
                        <button
                          type='button'
                          className={styles.groupActionButton}
                          onClick={() => onSendGroupDirectContributions?.(group.id)}
                          disabled={
                            !onSendGroupDirectContributions ||
                            group.directContribution.pendingChangesCount < 1 ||
                            isSubmittingDirectContribution
                          }
                          aria-label={`${sendDirectContributionsLabel} ${group.title}`}
                        >
                          {isSubmittingDirectContribution ? (
                            <Loading size='small' className={styles.groupActionLoading} />
                          ) : (
                            <IconSend className={styles.groupActionIcon} />
                          )}
                          {group.directContribution.pendingChangesCount > 0 && (
                            <span className={styles.groupActionBadge}>
                              {group.directContribution.pendingChangesCount}
                            </span>
                          )}
                        </button>
                      )}
                    </LayersPanelSortableGroupItem>
                  );
                })}
              </ul>
            </DragDropProvider>
          )}
        </div>
    </SlideUpPage>
  );
}
