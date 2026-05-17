// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Custom hook for drag and drop handling
 * Encapsulates all drag-and-drop related logic
 */

import { Dispatch, SetStateAction } from 'react';
import { DragEndEvent } from '@dnd-kit/core';
import { MessageInstance } from 'antd/es/message/interface';
import { issueAPI } from '../services/api';
import type { Issue } from '../types';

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
   * Helper function to check if an issue is a child of a parent
   */
  const isChildOf = (childId: string, parentId: string): boolean => {
    let currentIssue = issues.find((i) => i.id === childId);
    while (currentIssue?.parent_id) {
      if (currentIssue.parent_id === parentId) {
        return true;
      }
      currentIssue = issues.find((i) => i.id === currentIssue?.parent_id);
    }
    return false;
  };

  /**
   * Helper function to get all descendants of an issue
   */
  const getAllDescendants = (issueId: string): string[] => {
    const descendants: string[] = [];
    const children = issues.filter((i) => i.parent_id === issueId);

    for (const child of children) {
      descendants.push(child.id);
      descendants.push(...getAllDescendants(child.id));
    }

    return descendants;
  };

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

    const activeIssue = issues[activeIndex];
    const overIssue = issues[overIndex];

    // Ограничение перемещения дочерних задач
    // Дочерние задачи можно перемещать только между сестринскими (с тем же parent_id)
    if (activeIssue.parent_id) {
      // Проверяем, что целевая задача - сестринская (имеет того же родителя)
      if (activeIssue.parent_id !== overIssue.parent_id) {
        message.warning({
          content: '⚠ Дочерние задачи можно перемещать только между задачами с тем же родителем',
          duration: 3,
          style: { marginTop: '20px' },
        });
        return;
      }
    }

    // Запрет перетаскивания между родителями и их детьми
    // 1. Нельзя вставлять задачу между родителем и его прямым дочерним элементом
    if (activeIssue.parent_id === overIssue.id || overIssue.parent_id === activeIssue.id) {
      message.warning({
        content: '⚠ Нельзя перетаскивать задачу между родителем и его дочерним элементом',
        duration: 2,
        style: { marginTop: '20px' },
      });
      return;
    }

    // 2. Нельзя вставлять задачу между родителем и любым его потомком
    const activeDescendants = getAllDescendants(activeIssue.id);
    if (activeDescendants.includes(overIssue.id)) {
      message.warning({
        content: '⚠ Нельзя перетаскивать задачу в свои дочерние элементы',
        duration: 2,
        style: { marginTop: '20px' },
      });
      return;
    }

    // 3. Нельзя вставлять родителя в середину своих детей
    if (isChildOf(overIssue.id, activeIssue.id)) {
      message.warning({
        content: '⚠ Нельзя перетаскивать задачу в середину своей иерархии',
        duration: 2,
        style: { marginTop: '20px' },
      });
      return;
    }

    // 4. Нельзя вставлять задачу между любым родителем и его детьми
    // Проверяем, не разорвём ли мы цепочку родитель-ребёнок при вставке

    // Определяем целевую позицию после удаления перемещаемого элемента
    let checkPosition = overIndex;
    if (activeIndex < overIndex) {
      checkPosition = overIndex - 1; // Компенсируем сдвиг после удаления элемента
    }

    // Проверяем элемент перед целевой позицией
    if (checkPosition > 0) {
      const prevIssue = issues[checkPosition - 1];
      const nextIssue = issues[checkPosition];

      // Пропускаем проверку если один из элементов - это перемещаемая задача
      if (prevIssue.id !== activeIssue.id && nextIssue.id !== activeIssue.id) {
        // Если предыдущий элемент - родитель следующего, нельзя вставлять между ними
        if (nextIssue.parent_id === prevIssue.id) {
          message.warning({
            content: '⚠ Нельзя разрывать связь между родителем и дочерним элементом',
            duration: 2,
            style: { marginTop: '20px' },
          });
          return;
        }
      }
    }

    // Проверяем элемент после целевой позиции
    if (checkPosition < issues.length - 1) {
      const currentIssue = issues[checkPosition];
      const nextIssue = issues[checkPosition + 1];

      // Пропускаем проверку если один из элементов - это перемещаемая задача
      if (currentIssue.id !== activeIssue.id && nextIssue.id !== activeIssue.id) {
        // Если следующий элемент - ребёнок текущего, нельзя вставлять между ними
        if (nextIssue.parent_id === currentIssue.id) {
          message.warning({
            content: '⚠ Нельзя разрывать связь между родителем и дочерним элементом',
            duration: 2,
            style: { marginTop: '20px' },
          });
          return;
        }
      }
    }

    // Собираем все задачи, которые нужно переместить (родитель + все потомки)
    const issuesToMove: Issue[] = [activeIssue];
    const descendantIds = getAllDescendants(activeIssue.id);

    // Собираем всех потомков в правильном порядке (как они идут в текущем списке)
    const descendants = issues.filter(issue => descendantIds.includes(issue.id));
    issuesToMove.push(...descendants);

    // Создаём новый массив без перемещаемых задач
    const remainingIssues = issues.filter(issue =>
      issue.id !== activeIssue.id && !descendantIds.includes(issue.id)
    );

    // Находим новую позицию для вставки в массиве без перемещаемых задач
    const newOverIndex = remainingIssues.findIndex(i => i.id === overIssue.id);

    if (newOverIndex === -1) {
      // Если целевая задача была среди перемещаемых (не должно произойти из-за валидаций выше)
      return;
    }

    // Определяем, куда вставлять: до или после целевой задачи
    // Если тащим вниз (activeIndex < overIndex), вставляем после overIssue
    // Если тащим вверх (activeIndex > overIndex), вставляем до overIssue
    const insertPosition = activeIndex < overIndex ? newOverIndex + 1 : newOverIndex;

    // Вставляем все перемещаемые задачи в новую позицию
    const newIssues = [
      ...remainingIssues.slice(0, insertPosition),
      ...issuesToMove,
      ...remainingIssues.slice(insertPosition)
    ];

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
