/**
 * Custom hook for drag and drop handling
 * Encapsulates all drag-and-drop related logic
 */

import { Dispatch, SetStateAction } from 'react';
import { DragEndEvent } from '@dnd-kit/core';
import { MessageInstance } from 'antd/es/message/interface';
import { issueAPI } from '../services/api';

interface Issue {
  id: string;
  [key: string]: any;
}

interface UseDragAndDropHandlersReturn {
  handleDragEnd: (event: DragEndEvent) => Promise<void>;
}

/**
 * Custom hook for managing drag and drop operations
 */
export const useDragAndDropHandlers = (
  issues: Issue[],
  setIssues: Dispatch<SetStateAction<Issue[]>>,
  projectId: string | undefined,
  message: MessageInstance
): UseDragAndDropHandlersReturn => {
  /**
   * Handle drag end event - reorder issues
   */
  const handleDragEnd = async (event: DragEndEvent): Promise<void> => {
    const { active, over } = event;

    // If dropped on same position, do nothing
    if (!over || active.id === over.id) {
      return;
    }

    const activeIndex = issues.findIndex((i) => i.id === active.id);
    const overIndex = issues.findIndex((i) => i.id === over.id);

    if (activeIndex === -1 || overIndex === -1) {
      return;
    }

    // Create new array with reordered elements
    const newIssues = [...issues];
    const [movedIssue] = newIssues.splice(activeIndex, 1);
    newIssues.splice(overIndex, 0, movedIssue);

    // Update local state for immediate visual feedback
    setIssues(newIssues);

    // Send updated order to backend
    if (projectId) {
      try {
        await issueAPI.updateOrder(projectId, active.id as string, overIndex);
      } catch (error) {
        console.error('Failed to update issue order:', error);
        // Revert local change on error
        setIssues(issues);
        message.error({
          content: '✗ Ошибка при изменении порядка',
          duration: 2,
          style: { marginTop: '20px' },
        });
      }
    }
  };

  return {
    handleDragEnd,
  };
};
