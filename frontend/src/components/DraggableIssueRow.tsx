// SPDX-License-Identifier: AGPL-3.0-only

import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface DraggableIssueRowProps {
  issueId: string;
  children: React.ReactNode;
  isFirstRow?: boolean;
  isLastIssue?: boolean;
  nextIssueIsSubIssue?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  onDragListenersChange?: (listeners: any, attributes: any) => void;
}

export const DraggableIssueRow: React.FC<DraggableIssueRowProps> = ({
  issueId,
  children,
  isFirstRow = false,
  isLastIssue = false,
  nextIssueIsSubIssue = false,
  onMouseEnter,
  onMouseLeave,
  onDragListenersChange,
}) => {
  // Не применяем drag-and-drop для постоянной строки добавления
  const isPermanentRow = issueId === 'permanent-new-issue-row';

  const sortableResult = useSortable({
    id: issueId,
    disabled: isPermanentRow, // Отключаем сортировку для постоянной строки
  });

  const {
    setNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
    listeners,
    attributes,
  } = sortableResult;

  // Notify parent of drag listeners/attributes so they can apply to code column
  // Only run once on mount to get initial listeners
  // Не отправляем listeners для постоянной строки
  React.useEffect(() => {
    if (onDragListenersChange && !isPermanentRow) {
      onDragListenersChange(listeners, attributes);
    }
  }, [issueId]);

  const style = isPermanentRow ? {} : {
    transform: CSS.Transform.toString(transform),
    transition: transition || 'none',
    opacity: isDragging ? 0.5 : 1,
    backgroundColor: isOver ? '#f0f7ff' : 'transparent',
    boxShadow: isDragging ? '0 8px 16px rgba(0, 0, 0, 0.15)' : 'none',
  };

  return (
    <div
      ref={setNodeRef}
      style={{
        display: 'flex',
        width: '100%',
        borderBottom: isLastIssue || nextIssueIsSubIssue ? 'none' : '1px solid #d9d9d9',
        position: 'relative',
        ...style,
      }}
      {...(isFirstRow && {
        onMouseEnter,
        onMouseLeave,
      })}
    >
      {children}
    </div>
  );
};

export default DraggableIssueRow;
