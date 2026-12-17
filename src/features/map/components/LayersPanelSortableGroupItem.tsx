import type { ReactNode } from 'react';
import { useSortable } from '@dnd-kit/react/sortable';

import type { LayerGroupId } from '@/features/map/types/layerGroups';
import { joinCSSClassNames } from '@/shared/utils/join';

import styles from './LayersPanelSortableGroupItem.module.css';

import IconDragAndDrop from '@/shared/assets/icons/icon-drag\'n-drop.svg?react';

export interface LayersPanelSortableGroupItemProps {
  groupId: LayerGroupId;
  index: number;
  canReorder: boolean;
  reorderGroupLabel: string;
  children: ReactNode;
}

/**
 * One group of the "Mes couches" panel, with the handle that moves it above or below the other groups.
 */
export function LayersPanelSortableGroupItem({
  groupId,
  index,
  canReorder,
  reorderGroupLabel,
  children,
}: LayersPanelSortableGroupItemProps) {
  const { ref, handleRef, isDragSource } = useSortable({
    id: groupId,
    index,
    disabled: !canReorder,
  });

  return (
    <li
      ref={ref}
      className={joinCSSClassNames(styles.groupItem, isDragSource && styles.groupItemDragging)}
    >
      {children}
      <button
        ref={handleRef}
        type='button'
        className={styles.groupDragHandle}
        onContextMenu={(event) => event.preventDefault()}
        aria-label={reorderGroupLabel}
        disabled={!canReorder}
      >
        <IconDragAndDrop className={styles.groupDragHandleIcon} />
      </button>
    </li>
  );
}
