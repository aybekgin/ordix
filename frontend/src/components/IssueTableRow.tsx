// SPDX-License-Identifier: AGPL-3.0-only

import React, { useMemo, useRef, useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { Button, Input, DatePicker, Modal, message, Tag, Tooltip } from 'antd';
import { useTranslation } from 'react-i18next';
import { SearchOutlined, CalendarOutlined, UserAddOutlined, PlusOutlined, ArrowUpOutlined, ArrowDownOutlined, BorderHorizontalOutlined, DeleteOutlined, BugOutlined, ReloadOutlined } from '@ant-design/icons';
import DraggableIssueRow from './DraggableIssueRow';
import IssueDetailsPanel from './IssueDetailsPanel';
import IssueChartPanel from './IssueChartPanel';
import QuestionActionsMenu from './QuestionActionsMenu';
import {
  getCellText as getCellTextUtil,
  getCellHighlight as getCellHighlightUtil,
  getCellStatusType as getCellStatusTypeUtil,
  getCellResponsibles as getCellResponsiblesUtil,
  getPreviousComment,
  getStatusColor,
  getStatusBorderColor,
  getStatusInfo,
  getDisplayDate,
  getUpdateForColumn,
} from '../utils/cellRenderers';
import { findUpdateByColumn, getPreviousCommentByDate } from '../utils/updateLogic';
import { issueAPI } from '../services/api';
import type { Issue, ProjectColumn, StatusType, ProjectPermission, IssueLinkType } from '../types';

/**
 * Интерфейс для пропсов компонента IssueTableRow
 */
interface IssueTableRowProps {
  issue: Issue;
  issueIndex: number;
  sortedIssues: Issue[];
  projectCode: string;
  projectId: string;
  projectName: string;
  projectColumns: ProjectColumn[];
  hiddenColumns: Set<string>;
  columnHeaders: Array<{ date: string | null; label: string }>;
  todayStr: string;
  codeColumnWidth: number;
  questionColumnWidth: number;

  // UI state
  editingCellKey: string | null;
  editingDeadlineId: string | null;
  editingCommentDeadlineCellKey: string | null; // Новый state для редактирования due_date комментариев
  statusMenuCellKey: string | null;
  questionActionsMenuIssueId: string | null;
  editingResponsibleCellKey: string | null;
  hoveredCellKey: string | null;
  responsibleSearchInput: string;
  responsibleSearchResults: any[];
  selectedResponsibleIndex: number;
  // UI state для ответственных issue
  editingIssueResponsibleId: string | null;
  issueResponsibleSearchInput: string;
  issueResponsibleSearchResults: any[];
  selectedIssueResponsibleIndex: number;

  // Refs
  textareaRefs: React.MutableRefObject<Record<string, HTMLTextAreaElement | null>>;
  dragListeners?: Record<string, any>;

  // Handlers
  onCellChange: (issueId: string, date: string | null, value: string, updateId?: string) => void;
  onCellBlur: (cellKey: string) => void;
  onPaste: (e: React.ClipboardEvent<HTMLTextAreaElement>, issueId: string, date: string | null) => void;
  onQuestionChange: (issueId: string, value: string) => void;
  onDeadlineChange: (issueId: string, dateStr: string | null) => void;
  onParentChange: (issueId: string, parentId: string | null) => Promise<void>; // Handler для изменения иерархии
  onCommentDeadlineChange: (issueId: string, updateId: string, dateStr: string | null) => Promise<void>; // Новый handler для due_date комментариев
  onCommentDeadlineEditingChange: (cellKey: string | null) => void; // Новый handler для управления state редактирования
  onStatusChange: (issueId: string, updateId: string | undefined, statusType: StatusType | null) => Promise<void>;
  onSetResponsible: (issueId: string, date: string | null, responsible: any) => Promise<void>;
  onRemoveResponsible: (issueId: string, updateId: string | undefined, responsibleId: string) => void;
  onResponsibleSearchChange: (query: string, issueId: string, cellDate: string | null) => void;
  onResponsibleSearchSelect: (issueId: string, updateId: string | undefined, user: any) => void;
  onResponsibleEditingChange: (cellKey: string | null) => void;
  // Handlers для ответственных issue
  onSetIssueResponsible: (issueId: string, user: any) => Promise<void>;
  onRemoveIssueResponsible: (issueId: string, responsibleId: string) => void;
  onIssueResponsibleSearchChange: (query: string, issueId: string) => void;
  onIssueResponsibleSearchSelect: (issueId: string, user: any) => void;
  onIssueResponsibleEditingChange: (issueId: string | null) => void;
  onStatusMenuOpen: (cellKey: string | null) => void;
  onQuestionActionsMenuOpen: (issueId: string | null) => void;
  onEditingCellChange: (cellKey: string | null) => void;
  onEditingDeadlineIdChange: (issueId: string | null) => void;
  onHoverCellChange: (cellKey: string | null) => void;
  onAppendCommentForToday: (issueId: string) => void;
  onAddNewIssue: (parentIssueId: string, newIssue: Issue) => void;
  onCreateSubQuestion: (parentIssueId: string) => void;
  onEscalate: (issueId: string) => void;
  onDelegate: (issueId: string) => void;
  onShare: (issueId: string) => void;
  onMarkAsBug: (issueId: string) => void;
  onMarkAsRoutine: (issueId: string) => void;
  onRemoveIssue?: (issueId: string) => void; // Handler для удаления issue из списка
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onDragListenersChange: (listeners: any, attributes: any) => void;
  getColumnWidth: (date: string | null) => number | undefined;
  onIssueUpdate?: (issueId: string, updates: Partial<Issue>) => void; // Handler для обновления issue

  // Hierarchy props
  hasChildIssues: boolean;
  isParent: boolean;
  isCollapsed: boolean;
  level: number;
  hierarchyColumnWidth: number;
  onToggleCollapse: () => void;

  // Permissions
  canEditComment: boolean;
  userPermission: ProjectPermission | null;
  currentUserId: string | null;
  readOnly?: boolean;
}

/**
 * Компонент IssueTableRow - представляет одну строку в таблице задач
 *
 * Отвечает за:
 * - Рендеринг строки с кодом, вопросом и всеми ячейками дат
 * - Управление редактированием ячеек
 * - Отображение статусов и ответственных
 * - Drag & drop переупорядочивания
 *
 * @param props - пропсы компонента
 */
export const IssueTableRow: React.FC<IssueTableRowProps> = ({
  issue,
  issueIndex,
  sortedIssues,
  projectCode,
  projectId,
  projectName,
  projectColumns,
  hiddenColumns,
  columnHeaders,
  todayStr,
  codeColumnWidth,
  questionColumnWidth,
  editingCellKey,
  editingDeadlineId,
  editingCommentDeadlineCellKey,
  statusMenuCellKey,
  questionActionsMenuIssueId,
  editingResponsibleCellKey,
  hoveredCellKey,
  responsibleSearchInput,
  responsibleSearchResults,
  selectedResponsibleIndex,
  editingIssueResponsibleId,
  issueResponsibleSearchInput,
  issueResponsibleSearchResults,
  selectedIssueResponsibleIndex,
  textareaRefs,
  dragListeners,
  onCellChange,
  onCellBlur,
  onPaste,
  onQuestionChange,
  onDeadlineChange,
  onParentChange,
  onCommentDeadlineChange,
  onCommentDeadlineEditingChange,
  onStatusChange,
  onSetResponsible,
  onRemoveResponsible,
  onResponsibleSearchChange,
  onResponsibleSearchSelect,
  onResponsibleEditingChange,
  onSetIssueResponsible,
  onRemoveIssueResponsible,
  onIssueResponsibleSearchChange,
  onIssueResponsibleSearchSelect,
  onIssueResponsibleEditingChange,
  onStatusMenuOpen,
  onQuestionActionsMenuOpen,
  onEditingCellChange,
  onEditingDeadlineIdChange,
  onHoverCellChange,
  onAppendCommentForToday,
  onAddNewIssue,
  onCreateSubQuestion,
  onEscalate,
  onDelegate,
  onShare,
  onMarkAsBug,
  onMarkAsRoutine,
  onRemoveIssue,
  onMouseEnter,
  onMouseLeave,
  onDragListenersChange,
  getColumnWidth,
  onIssueUpdate,
  hasChildIssues,
  isParent,
  isCollapsed,
  level,
  hierarchyColumnWidth,
  onToggleCollapse,
  canEditComment,
  userPermission,
  currentUserId,
  readOnly = false,
}) => {
  const { t } = useTranslation();
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Track hover state for plus button
  const [hoveredPlusButton, setHoveredPlusButton] = React.useState(false);

  // State for issue details modal
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [fullIssueData, setFullIssueData] = useState<Issue | null>(null);
  const [loadingFullIssue, setLoadingFullIssue] = useState(false);

  // Sprint toggle handler
  const handleSprintToggle = async () => {
    const newValue = !issue.is_in_sprint;

    // Optimistic UI update
    if (onIssueUpdate) {
      onIssueUpdate(issue.id, { is_in_sprint: newValue });
    }

    try {
      const response = await issueAPI.toggleSprint(issue.id, newValue);

      // Update with backend response
      if (onIssueUpdate && response.data?.issue) {
        onIssueUpdate(issue.id, { is_in_sprint: response.data.issue.is_in_sprint });
      }
    } catch (error: any) {
      // Rollback on error
      if (onIssueUpdate) {
        onIssueUpdate(issue.id, { is_in_sprint: issue.is_in_sprint });
      }
      message.error(error?.response?.data?.message || t('row.sprintStatusFailed'));
    }
  };

  /**
   * Проверяет, может ли пользователь редактировать конкретный комментарий
   * - VIEWER: не может редактировать ничего
   * - CONTRIBUTOR: может редактировать только свои комментарии
   * - EDITOR/OWNER: может редактировать любые комментарии
   */
  const canEditThisComment = (authorId: string | undefined): boolean => {
    if (!canEditComment) return false; // VIEWER или нет прав вообще

    // null permission означает что пользователь не член проекта,
    // но может иметь доступ через роль в компании (ADMIN/OWNER)
    // Разрешаем как для OWNER/EDITOR
    if (!userPermission) return true;

    // EDITOR и OWNER могут редактировать любые комментарии
    if (userPermission === 'OWNER' || userPermission === 'EDITOR') {
      return true;
    }

    // CONTRIBUTOR может редактировать только свои комментарии
    if (userPermission === 'CONTRIBUTOR') {
      return authorId === currentUserId;
    }

    return false;
  };

  /**
   * Определяет тип связи задачи с текущим проектом
   * Returns: 'ORIGIN' | 'ESCALATED_OUT' | 'ESCALATED_IN' | 'DELEGATED_OUT' | 'DELEGATED_IN' | 'SHARED' | null
   */
  const getIssueLinkType = (): 'ORIGIN' | 'ESCALATED_OUT' | 'ESCALATED_IN' | 'DELEGATED_OUT' | 'DELEGATED_IN' | 'SHARED' | null => {
    if (!issue.projectLinks || issue.projectLinks.length === 0) {
      return null;
    }

    // Найти связь с текущим проектом
    const currentLink = issue.projectLinks.find(link => link.project_id === projectId);
    if (!currentLink) return null;

    // Если ORIGIN - задача создана в этом проекте
    if (currentLink.link_type === 'ORIGIN') {
      // Проверить, есть ли ESCALATED связи (задача эскалирована куда-то)
      const hasEscalatedOut = issue.projectLinks.some(
        link => link.project_id !== projectId && link.link_type === 'ESCALATED'
      );
      // Проверить, есть ли DELEGATED связи (задача делегирована куда-то)
      const hasDelegatedOut = issue.projectLinks.some(
        link => link.project_id !== projectId && link.link_type === 'DELEGATED'
      );

      if (hasEscalatedOut) return 'ESCALATED_OUT';
      if (hasDelegatedOut) return 'DELEGATED_OUT';
      return 'ORIGIN';
    }

    // Если ESCALATED - задача пришла сюда через эскалацию
    if (currentLink.link_type === 'ESCALATED') {
      return 'ESCALATED_IN';
    }

    // Если DELEGATED - задача пришла сюда через делегирование
    if (currentLink.link_type === 'DELEGATED') {
      return 'DELEGATED_IN';
    }

    // Если SHARED - задача расширена в этот проект
    if (currentLink.link_type === 'SHARED') {
      return 'SHARED';
    }

    // Другие типы - не обрабатываем
    return null;
  };

  /**
   * Единая функция расфокуса textarea и ячейки
   * Вызывается как при нажатии Escape, так и при обычном blur события
   * При вызове из onBlur не нужно вызывать textarea.blur() снова (т.к. blur уже произошел)
   * При вызове из Escape нужно сначала вызвать textarea.blur()
   * @param cellKey - ключ ячейки в формате `${issueId}-${date}`
   * @param fromBlurEvent - true если функция вызвана из обработчика onBlur
   */
  const handleTextareaBlur = (cellKey: string, fromBlurEvent: boolean = false) => {
    const textarea = textareaRefs.current[cellKey];
    if (textarea && !fromBlurEvent) {
      // Убираем фокус с textarea только если вызвано не из blur события
      textarea.blur();
    }
    // Затем сбрасываем состояние редактирования
    onEditingCellChange(null);
    // Закрываем меню статусов
    onStatusMenuOpen(null);
    // И вызываем обработчик сохранения данных
    onCellBlur(cellKey);
  };

  // Загрузка полных данных issue при открытии модалки
  const handleOpenDetailsModal = async () => {
    setIsDetailsModalOpen(true);
    setLoadingFullIssue(true);
    try {
      const response = await issueAPI.getById(issue.id, projectId);
      console.log('Full issue data loaded:', response.data);

      // Преобразуем updates для совместимости с Issue интерфейсом
      const issueData = response.data;
      const today = new Date();
      const todayStr = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;

      const transformedIssue: Issue = {
        id: issueData.id,
        number: issueData.number,
        question: issueData.name, // API возвращает 'name', а Issue ожидает 'question'
        due_date: issueData.due_date,
        parent_id: issueData.parent_id,
        projectLinks: issueData.projectLinks, // Копируем projectLinks из API ответа
        updates: (issueData.updates || []).map((update: any) => {
          // Преобразуем created_at в формат ДД.ММ.ГГГГ (только дата без времени для date)
          let displayDate = todayStr;
          if (update.created_at) {
            const dateObj = new Date(update.created_at);
            displayDate = `${String(dateObj.getDate()).padStart(2, '0')}.${String(dateObj.getMonth() + 1).padStart(2, '0')}.${dateObj.getFullYear()}`;
          }

          const isTodayDate = displayDate === todayStr;

          return {
            id: update.id,
            date: isTodayDate ? 'today' : displayDate,
            comment: update.comment,
            statusType: update.status_type,
            originalComment: update.comment,
            createdAt: update.created_at, // Сохраняем полную дату с временем для сортировки
            responsibles: update.responsibles || [],
            author: update.author,
            due_date: update.due_date,
          };
        }),
      };

      setFullIssueData(transformedIssue);
    } catch (error) {
      console.error('Failed to load full issue data:', error);
      // Если не удалось загрузить, используем текущие данные
      setFullIssueData(issue);
    } finally {
      setLoadingFullIssue(false);
    }
  };

  // Удаление связи вопроса с проектом
  const handleRemoveProjectLink = async (linkProjectId: string, linkProjectName: string) => {
    Modal.confirm({
      title: t('row.unlinkProjectTitle'),
      content: `Вопрос будет удален из проекта "${linkProjectName}"`,
      okText: t('common.remove'),
      okType: 'danger',
      cancelText: t('common.cancel'),
      onOk: async () => {
        try {
          await issueAPI.removeProjectLink(issue.id, linkProjectId);
          message.success(t('row.linkRemoved'));

          // Если удалили связь с текущим проектом - закрыть модалку и убрать задачу из списка
          if (linkProjectId === projectId) {
            setIsDetailsModalOpen(false);
            if (onRemoveIssue) {
              onRemoveIssue(issue.id);
            }
          } else {
            // Если удалили связь с другим проектом - перезагрузить данные модалки
            try {
              await handleOpenDetailsModal();
            } catch (reloadError) {
              console.error('Failed to reload issue data:', reloadError);
            }
          }
        } catch (error: any) {
          const errorCode = error.response?.data?.code;
          if (errorCode === 'CANNOT_REMOVE_LAST_ORIGIN') {
            message.error(t('row.cannotRemoveOrigin'));
          } else if (errorCode === 'CANNOT_REMOVE_LAST_LINK') {
            message.error(t('row.cannotRemoveLast'));
          } else if (errorCode === 'LINK_NOT_FOUND') {
            message.error(t('row.linkNotFound'));
          } else if (errorCode === 'MULTI_TENANCY_VIOLATION') {
            message.error(t('row.cannotRemoveOtherCompany'));
          } else {
            message.error(t('row.removeLinkFailed'));
          }
        }
      }
    });
  };

  const lastStatusType = useMemo(() => {
    // Get the last comment's status type from the issue
    if (issue.updates.length === 0) return undefined;
    const lastUpdate = issue.updates[issue.updates.length - 1];
    return lastUpdate?.statusType;
  }, [issue.updates]);
  const issueBorderColor = useMemo(() => getStatusBorderColor(lastStatusType), [lastStatusType]);
  const isLastIssue = useMemo(() => issueIndex === sortedIssues.length - 1, [issueIndex, sortedIssues.length]);
  const nextIssueIsSubIssue = useMemo(() => !isLastIssue && Boolean(sortedIssues[issueIndex + 1]?.parent_id), [isLastIssue, issueIndex, sortedIssues]);
  const isFirstRow = useMemo(() => issueIndex === 0, [issueIndex]);

  // Автоматически открывать меню статусов при редактировании комментария
  useEffect(() => {
    if (editingCellKey) {
      // Проверяем, что редактируется ячейка комментария для текущего issue
      // cellKey формат: `${issue.id}-${date}` где date это 'today', 'last', или дата
      const cellKeyParts = editingCellKey.split('-');
      const lastPart = cellKeyParts[cellKeyParts.length - 1];

      // Проверяем, что это ячейка текущего issue и это не вопрос (не 'null')
      if (editingCellKey.startsWith(issue.id + '-') && lastPart !== 'null') {
        // Автоматически открываем меню статусов только если оно еще не открыто для этой ячейки
        // И только если НЕ редактируем ответственных и НЕ редактируем due_date комментария
        const isEditingResponsible = editingResponsibleCellKey === editingCellKey;
        const isEditingCommentDeadline = editingCommentDeadlineCellKey === editingCellKey;

        if (statusMenuCellKey !== editingCellKey && !isEditingResponsible && !isEditingCommentDeadline) {
          onStatusMenuOpen(editingCellKey);
        }
      }
    }
  }, [editingCellKey, issue.id, statusMenuCellKey, editingResponsibleCellKey, editingCommentDeadlineCellKey, onStatusMenuOpen]);

  // Автоматически открывать меню действий при редактировании вопроса
  useEffect(() => {
    if (editingCellKey && canEditComment) {
      const cellKeyParts = editingCellKey.split('-');
      const lastPart = cellKeyParts[cellKeyParts.length - 1];

      // Проверяем, что это вопрос (последняя часть cellKey === 'null')
      if (editingCellKey.startsWith(issue.id + '-') && lastPart === 'null') {
        // Автоматически открываем меню действий только если оно еще не открыто
        // И только если НЕ редактируем ответственных issue и НЕ редактируем due_date issue
        const isEditingIssueResponsible = editingIssueResponsibleId === issue.id;
        const isEditingIssueDeadline = editingDeadlineId === issue.id;

        if (questionActionsMenuIssueId !== issue.id && !isEditingIssueResponsible && !isEditingIssueDeadline) {
          onQuestionActionsMenuOpen(issue.id);
        }
      }
    }
  }, [editingCellKey, issue.id, questionActionsMenuIssueId, editingIssueResponsibleId, editingDeadlineId, canEditComment, onQuestionActionsMenuOpen]);

  return (
    <DraggableIssueRow
      issueId={issue.id}
      isFirstRow={isFirstRow}
      isLastIssue={isLastIssue}
      nextIssueIsSubIssue={nextIssueIsSubIssue}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onDragListenersChange={onDragListenersChange}
    >
      {/* Столбец с кнопками +/- для иерархии (показывается только если есть вложенные задачи) */}
      {hasChildIssues && (() => {
        // Цвета для разных уровней вложенности
        const levelColors = [
          '#1890ff', // Уровень 0 - синий
          '#52c41a', // Уровень 1 - зелёный
          '#faad14', // Уровень 2 - оранжевый
          '#f5222d', // Уровень 3 - красный
          '#722ed1', // Уровень 4 - фиолетовый
          '#13c2c2', // Уровень 5 - бирюзовый
          '#eb2f96', // Уровень 6 - розовый
        ];

        const getColorForLevel = (lvl: number) => {
          return levelColors[lvl % levelColors.length];
        };

        const currentColor = getColorForLevel(level);

        return (
        <div
          style={{
            width: `${hierarchyColumnWidth}px`,
            borderRight: '1px solid #d9d9d9',
            borderLeft: 'none',
            borderTop: 'none',
            borderBottom: 'none',
            backgroundColor: '#fff',
            flexShrink: 0,
            position: 'sticky',
            left: 0,
            zIndex: 9,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start',
            padding: '4px',
          }}
        >
          {/* Отрисовка вертикальных линий для показа иерархии */}
          {Array.from({ length: level }).map((_, idx) => {
            // idx - это уровень линии (0 для корневых, 1 для дочерних и т.д.)
            // Находим предка текущей задачи на уровне idx+1 (поднимаемся на level - idx - 1 уровней вверх)

            let ancestorAtTargetLevel = issue;
            for (let i = 0; i < level - idx - 1; i++) {
              const parent = sortedIssues.find(si => si.id === ancestorAtTargetLevel.parent_id);
              if (!parent) break;
              ancestorAtTargetLevel = parent;
            }

            // ancestorAtTargetLevel теперь на уровне idx + 1
            // Проверяем, есть ли после текущей задачи еще сестринские задачи для ancestorAtTargetLevel
            const ancestorParentId = ancestorAtTargetLevel.parent_id;

            let shouldStopAtMiddle = true;

            // Ищем следующие задачи в списке
            for (let i = issueIndex + 1; i < sortedIssues.length; i++) {
              const nextIssue = sortedIssues[i];

              // Вычисляем уровень следующей задачи
              let nextLevel = 0;
              let temp = nextIssue;
              while (temp && temp.parent_id) {
                nextLevel++;
                const parent: Issue | undefined = sortedIssues.find(si => si.id === temp!.parent_id);
                if (!parent) break;
                temp = parent;
              }

              // Если следующая задача на уровне строго меньше чем idx+1, значит вышли из поддерева
              if (nextLevel < idx + 1) {
                break;
              }

              // Если следующая задача на уровне idx+1 или глубже
              if (nextLevel >= idx + 1) {
                // Поднимаемся от следующей задачи до уровня idx+1
                let nextAncestor = nextIssue;
                for (let j = 0; j < nextLevel - idx - 1; j++) {
                  const parent = sortedIssues.find(si => si.id === nextAncestor.parent_id);
                  if (!parent) break;
                  nextAncestor = parent;
                }

                // Если у этого предка тот же родитель, что у ancestorAtTargetLevel - линия продолжается
                if (nextAncestor.parent_id === ancestorParentId) {
                  shouldStopAtMiddle = false;
                  break;
                }
              }
            }

            return (
              <div
                key={idx}
                style={{
                  position: 'absolute',
                  left: `${8 + idx * 16}px`,
                  top: 0,
                  bottom: shouldStopAtMiddle ? '50%' : 0,
                  width: '2px',
                  backgroundColor: getColorForLevel(idx),
                }}
              />
            );
          })}

          {/* Горизонтальная линия к кнопке */}
          {level > 0 && (
            <div
              style={{
                position: 'absolute',
                left: `${8 + (level - 1) * 16}px`,
                top: '50%',
                width: `${16}px`,
                height: '2px',
                backgroundColor: getColorForLevel(level - 1),
              }}
            />
          )}

          {/* Отступ для кнопки */}
          <div style={{ width: `${level * 16}px` }} />

          {isParent ? (
            <>
              <Button
                type="text"
                size="small"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleCollapse();
                }}
                style={{
                  padding: '0',
                  minWidth: '16px',
                  height: '16px',
                  fontSize: '10px',
                  fontWeight: 'bold',
                  lineHeight: '1',
                  border: `2px solid ${currentColor}`,
                  borderRadius: '2px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: currentColor,
                  backgroundColor: '#fff',
                  zIndex: 1,
                }}
              >
                {isCollapsed ? '+' : '−'}
              </Button>
              {/* Вертикальная линия от кнопки до низа ячейки */}
              {!isCollapsed && (() => {
                // Находим последнюю дочернюю задачу текущей родительской задачи
                let lastChildIndex = -1;
                for (let i = issueIndex + 1; i < sortedIssues.length; i++) {
                  if (sortedIssues[i].parent_id === issue.id) {
                    lastChildIndex = i;
                  } else if (!sortedIssues[i].parent_id ||
                             (sortedIssues[i].parent_id !== issue.id &&
                              !sortedIssues.slice(issueIndex + 1, i).some(si => si.id === sortedIssues[i].parent_id))) {
                    // Встретили задачу не из нашего поддерева - прерываем поиск
                    break;
                  }
                }

                // Если есть дочерние задачи, линия идёт до низа, иначе не показываем
                const hasChildren = lastChildIndex > issueIndex;

                return hasChildren ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: `${level * 16 + 8}px`,
                      top: '50%',
                      bottom: 0,
                      width: '2px',
                      backgroundColor: currentColor,
                    }}
                  />
                ) : null;
              })()}
            </>
          ) : level > 0 ? (
            // Для дочерних задач без детей показываем маленький маркер
            <div
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: currentColor,
                marginLeft: '5px',
              }}
            />
          ) : null}
        </div>
        );
      })()}

      {/* Столбец с кодом задачи */}
      {!hiddenColumns.has('code') && (() => {
        // Проверить, является ли текущий проект ORIGIN для этой задачи
        const currentLink = issue.projectLinks?.find(link => link.project_id === projectId);
        const isOriginProject = currentLink?.link_type === 'ORIGIN';
        const canDrag = issue.id !== 'permanent-new-issue-row' && isOriginProject;

        return (
          <div
            style={{
              width: `${codeColumnWidth}px`,
              borderRight: '1px solid #d9d9d9',
              borderTop: issue.parent_id ? '1px solid #d9d9d9' : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '8px',
              paddingTop: '16px',
              flexShrink: 0,
              backgroundColor: '#fff',
              position: 'sticky',
              left: hasChildIssues ? `${hierarchyColumnWidth}px` : 0,
              zIndex: 9,
              fontSize: '16px',
              fontWeight: '400',
              color: '#000',
              textAlign: 'center',
              cursor: canDrag ? 'grab' : 'default',
            }}
            {...(canDrag && dragListeners ? (dragListeners[issue.id]?.listeners || {}) : {})}
            {...(canDrag && dragListeners ? (dragListeners[issue.id]?.attributes || {}) : {})}
          >
          {/* Иконка типа связи + Номер задачи */}
          {(() => {
            // Найти ORIGIN связь для получения кода проекта и номера
            const originLink = issue.projectLinks?.find(link => link.link_type === 'ORIGIN');
            const issueCode = originLink?.project_code || projectCode;
            const issueNumber = originLink?.number || issue.number;

            // Определить тип связи текущего проекта с задачей
            const currentLink = issue.projectLinks?.find(link => link.project_id === projectId);
            const linkType = currentLink?.link_type;

            // Показываем иконку только если это НЕ ORIGIN
            let IconComponent = null;
            let iconColor = '';
            let tooltipText = '';

            if (linkType && linkType !== 'ORIGIN') {
              if (linkType === 'ESCALATED') {
                IconComponent = ArrowUpOutlined;
                iconColor = '#ff4d4f'; // Красный как в меню
                tooltipText = `Эскалирован из ${originLink?.project_name || originLink?.project_code || 'другого проекта'}`;
              } else if (linkType === 'DELEGATED') {
                IconComponent = ArrowDownOutlined;
                iconColor = '#1890ff'; // Синий как в меню
                tooltipText = `Делегирован из ${originLink?.project_name || originLink?.project_code || 'другого проекта'}`;
              } else if (linkType === 'SHARED') {
                IconComponent = BorderHorizontalOutlined;
                iconColor = '#52c41a'; // Зелёный как в меню
                tooltipText = `Расширен из ${originLink?.project_name || originLink?.project_code || 'другого проекта'}`;
              }
            }

            const issueNumberText = issueCode && issueNumber ? `${issueCode}-${issueNumber}` : '';

            return (
              <span style={{ whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center' }}>
                {/* Иконка с outline кружочком */}
                {IconComponent && (
                  <Tooltip title={tooltipText}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      border: `1px solid ${iconColor}`,
                      marginRight: '4px'
                    }}>
                      <IconComponent style={{ fontSize: '10px', color: iconColor }} />
                    </span>
                  </Tooltip>
                )}
                {issueNumberText}
              </span>
            );
          })()}
          </div>
        );
      })()}

      {/* Столбец "Вопрос" */}
      <div
        style={{
          ...(hiddenColumns.has('last') && hiddenColumns.has('today')
            ? { flex: 1, minWidth: 0 }
            : {
                width: `${questionColumnWidth}px`,
                flexShrink: 0,
              }
          ),
          borderRight: '1px solid #d9d9d9',
          borderTop: issue.parent_id ? '1px solid #d9d9d9' : 'none',
          display: 'flex',
          alignItems: 'flex-start',
          padding: '8px',
          backgroundColor: '#fff',
          cursor: canEditComment ? 'text' : 'default',
          borderLeft: 'none',
          position: 'sticky',
          left: hiddenColumns.has('code')
            ? (hasChildIssues ? `${hierarchyColumnWidth}px` : 0)
            : (hasChildIssues ? `${codeColumnWidth + hierarchyColumnWidth}px` : `${codeColumnWidth}px`),
          zIndex: editingIssueResponsibleId === issue.id || questionActionsMenuIssueId === issue.id ? 1000 : 9,
        }}
        onClick={(e) => {
          if (canEditComment) {
            const cellKey = `${issue.id}-null`;
            onEditingCellChange(cellKey);
            setTimeout(() => {
              const textarea = textareaRefs.current[cellKey];
              if (textarea) {
                textarea.focus();
                // НЕ перемещаем курсор здесь - это делается в onFocus на textarea
              }
            }, 0);
          }
        }}
        onMouseEnter={() => onHoverCellChange(`${issue.id}-question`)}
        onMouseLeave={() => onHoverCellChange(null)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', width: '100%', gap: '4px', position: 'relative' }}>
          <div style={{ flex: 1 }}>
            <Input.TextArea
              ref={(el) => {
                if (el) {
                  const textareaEl = el?.resizableTextArea?.textArea || null;
                  if (textareaEl) {
                    textareaRefs.current[`${issue.id}-null`] = textareaEl;
                    (textareaEl as any).__issueId = issue.id;
                  }
                }
              }}
              value={issue.question}
              placeholder={t('row.addIssuePlaceholder')}
              onChange={(e) => {
                let issueId = issue.id;
                if ((e.target as any).__issueId) {
                  issueId = (e.target as any).__issueId;
                }
                onQuestionChange(issueId, e.target.value);
              }}
              onPaste={(e) => {
                onPaste(e, issue.id, null);
              }}
              onKeyDown={async (e) => {
                // Ctrl+Enter, Cmd+Enter, Alt+Enter, Option+Enter - сохранить и blur
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || e.altKey)) {
                  e.preventDefault();
                  e.currentTarget.blur();
                  return;
                }

                if (e.key === 'Escape') {
                  e.currentTarget.blur();
                }
                if (e.key === 'Enter' && canEditComment) {
                  e.preventDefault();
                  const currentValue = e.currentTarget.value.trim();

                  if (currentValue) {
                    // Если текущая задача - родитель (isParent = true), создаем дочернюю задачу
                    // Иначе создаем сестринскую (с тем же parent_id)
                    const newEmptyIssue = {
                      id: Math.random().toString(36).substr(2, 9),
                      question: '',
                      updates: [],
                      isTemporary: true,
                      parent_id: isParent ? issue.id : (issue.parent_id || undefined),
                    };

                    onAddNewIssue(issue.id, newEmptyIssue);
                  } else {
                    e.currentTarget.blur();
                  }
                }
              }}
              autoSize={{ minRows: 1 }}
              readOnly={!canEditComment}
              style={{
                border: 'none',
                outline: 'none',
                width: '100%',
                padding: '8px',
                fontSize: '16px',
                resize: 'none',
                backgroundColor: 'transparent',
                lineHeight: '1.5',
              }}
              onMouseDown={(e) => {
                // Запоминаем, был ли фокус уже на этом элементе ДО клика
                const textarea = e.target as HTMLTextAreaElement;
                const hadFocus = document.activeElement === textarea;
                (textarea as any).__hadFocusBeforeClick = hadFocus;
              }}
              onFocus={(e) => {
                e.target.style.outline = 'none';
                e.target.style.boxShadow = 'none';

                // Перемещаем курсор в конец только если фокус пришёл извне
                // undefined или false означают, что фокуса не было - нужно переместить курсор
                // true означает, что фокус уже был - НЕ перемещаем курсор
                const hadFocusBeforeClick = (e.target as any).__hadFocusBeforeClick === true;

                if (!hadFocusBeforeClick) {
                  setTimeout(() => {
                    e.target.selectionStart = e.target.value.length;
                    e.target.selectionEnd = e.target.value.length;
                  }, 0);
                }
              }}
              onBlur={(e) => {
                let issueId = issue.id;
                if ((e.target as any).__issueId) {
                  issueId = (e.target as any).__issueId;
                }
                const cellKey = `${issueId}-null`;
                // Закрываем меню действий с вопросом и ячейку редактирования
                onQuestionActionsMenuOpen(null);
                onEditingCellChange(null);
                onCellBlur(cellKey);
              }}
            />
          </div>

          {/* Ответственные за issue */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '4px', position: 'relative', zIndex: 100 }}>
            {/* Bug/Routine type indicator */}
            {issue.issue_type && issue.issue_type !== 'REGULAR' && (
              <>
                {issue.issue_type === 'BUG' && (
                  <Tooltip title={t('actions.bug')}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      border: '1px solid #fa8c16',
                    }}>
                      <BugOutlined style={{ fontSize: '10px', color: '#fa8c16' }} />
                    </span>
                  </Tooltip>
                )}
                {issue.issue_type === 'ROUTINE' && (
                  <Tooltip title={t('actions.routine')}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      border: '1px solid #13c2c2',
                    }}>
                      <ReloadOutlined style={{ fontSize: '10px', color: '#13c2c2' }} />
                    </span>
                  </Tooltip>
                )}
              </>
            )}

            {/* Бадж со статусом из последнего комментария */}
            {(() => {
              // Получаем последний комментарий (последний элемент в updates)
              const lastUpdate = issue.updates.length > 0 ? issue.updates[issue.updates.length - 1] : null;
              const statusType = lastUpdate?.statusType;

              if (statusType) {
                const statusInfo = getStatusInfo(statusType);
                return (
                  <div
                    style={{
                      padding: '2px 8px',
                      borderRadius: '10px',
                      backgroundColor: statusInfo.bgColor,
                      border: `1px solid ${statusInfo.borderColor}`,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    title={statusInfo.label}
                  >
                    <span style={{ fontSize: '11px', fontWeight: 500, color: statusInfo.borderColor, whiteSpace: 'nowrap' }}>
                      {statusInfo.label}
                    </span>
                  </div>
                );
              }
              return null;
            })()}

            {/* Sprint badge */}
            {!hiddenColumns.has('sprint') && !readOnly && (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  handleSprintToggle();
                }}
                style={{
                  padding: '2px 8px',
                  borderRadius: '10px',
                  backgroundColor: issue.is_in_sprint ? '#f6ffed' : '#f5f5f5',
                  border: `1px solid ${issue.is_in_sprint ? '#b7eb8f' : '#d9d9d9'}`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
                title={issue.is_in_sprint ? t('row.removeFromSprint') : t('row.addToSprint')}
              >
                <span style={{ fontSize: '11px', fontWeight: 500, color: issue.is_in_sprint ? '#52c41a' : '#999', whiteSpace: 'nowrap' }}>
                  Спринт
                </span>
              </div>
            )}

            {/* Бадж срока или иконка календаря */}
            {issue.due_date ? (
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  if (canEditComment) {
                    onEditingDeadlineIdChange(issue.id);
                  }
                }}
                style={{
                  padding: '2px 8px',
                  borderRadius: '10px',
                  backgroundColor: '#fff',
                  border: '1px solid #d9d9d9',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: canEditComment ? 'pointer' : 'default',
                }}
                title={canEditComment ? t('row.changeDue') : t('stats.dueDate')}
              >
                <span style={{ fontSize: '11px', fontWeight: 500, color: '#666', whiteSpace: 'nowrap' }}>
                  Срок: {dayjs(issue.due_date).format('DD.MM.YYYY')}
                </span>
              </div>
            ) : canEditComment ? (
              <Button
                type="text"
                size="small"
                icon={<CalendarOutlined />}
                onClick={(e) => {
                  e.stopPropagation();
                  onEditingDeadlineIdChange(issue.id);
                }}
                style={{
                  padding: '2px',
                  minWidth: '20px',
                  height: '20px',
                  width: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  fontSize: '12px',
                  color: '#fff',
                  border: 'none',
                  backgroundColor: '#1890ff',
                  opacity: hoveredCellKey === `${issue.id}-question` ? 1 : 0.15,
                  transition: 'opacity 0.2s ease',
                }}
                title={t('row.setDue')}
              />
            ) : null}

            {/* Поле поиска или кнопка добавления */}
            {editingIssueResponsibleId === issue.id ? (
              <div style={{ position: 'relative', width: '200px', flexShrink: 0 }}>
                <Input
                  autoFocus
                  placeholder={t('responsibles.searchPlaceholder')}
                  value={issueResponsibleSearchInput}
                  onChange={(e) => {
                    onIssueResponsibleSearchChange(e.target.value, issue.id);
                  }}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (selectedIssueResponsibleIndex >= 0 && selectedIssueResponsibleIndex < issueResponsibleSearchResults.length) {
                        const user = issueResponsibleSearchResults[selectedIssueResponsibleIndex];
                        await onIssueResponsibleSearchSelect(issue.id, user);
                        onIssueResponsibleEditingChange(null);
                      }
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      onIssueResponsibleEditingChange(null);
                    }
                  }}
                  onBlur={() => {
                    setTimeout(() => {
                      onIssueResponsibleEditingChange(null);
                    }, 100);
                  }}
                  style={{
                    backgroundColor: 'transparent',
                    border: 'none',
                    outline: 'none',
                    boxShadow: 'none',
                    borderRadius: '0',
                    padding: '0',
                    margin: '0',
                    width: '100%',
                  }}
                />

                {issueResponsibleSearchResults.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      backgroundColor: '#fff',
                      border: '1px solid #d9d9d9',
                      borderRadius: '4px',
                      marginTop: '4px',
                      zIndex: 10000,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                      maxHeight: '200px',
                      overflowY: 'auto',
                    }}
                  >
                    {issueResponsibleSearchResults.map((user: any) => (
                      <div
                        key={user.id}
                        onMouseDown={async (e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          await onIssueResponsibleSearchSelect(issue.id, user);
                          onIssueResponsibleEditingChange(null);
                        }}
                        style={{
                          padding: '8px 12px',
                          cursor: 'pointer',
                          borderBottom: '1px solid #f0f0f0',
                          backgroundColor: '#fff',
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#e6f7ff')}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fff')}
                      >
                        <div style={{ fontWeight: 500, fontSize: '14px' }}>{user.name}</div>
                        <div style={{ fontSize: '12px', color: '#999' }}>@{user.account}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : canEditComment ? (
              <Button
                type="text"
                size="small"
                icon={<UserAddOutlined />}
                onClick={(e) => {
                  e.stopPropagation();
                  onIssueResponsibleEditingChange(issue.id);
                }}
                style={{
                  padding: '2px',
                  minWidth: '20px',
                  height: '20px',
                  width: '20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '50%',
                  fontSize: '12px',
                  color: '#fff',
                  border: 'none',
                  backgroundColor: '#1890ff',
                  opacity: hoveredCellKey === `${issue.id}-question` ? 1 : 0.15,
                  transition: 'opacity 0.2s ease',
                }}
                title={t('responsibles.add')}
              />
            ) : null}

            {/* Показываем выбранных ответственных */}
            {(issue.responsibles || []).map((responsible) => (
              <div key={responsible.id} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ fontSize: '12px', color: '#666', whiteSpace: 'nowrap' }}>{responsible.name}</span>
                {canEditComment && (
                  <Button
                    type="text"
                    size="small"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveIssueResponsible(issue.id, responsible.id);
                    }}
                    style={{ padding: '0 4px', minWidth: 'auto', height: 'auto', color: '#999' }}
                  >
                    ✕
                  </Button>
                )}
              </div>
            ))}

            {/* DatePicker для установки срока */}
            {editingDeadlineId === issue.id && (
              <div style={{ position: 'absolute', zIndex: 10000 }}>
                <DatePicker
                  autoFocus
                  open
                  allowClear
                  value={issue.due_date ? dayjs(issue.due_date) : null}
                  onChange={async (date) => {
                    if (date) {
                      const dateStr = date.format('YYYY-MM-DD');
                      await onDeadlineChange(issue.id, dateStr);
                    } else {
                      // Дата очищена - отправляем null
                      await onDeadlineChange(issue.id, null);
                    }
                  }}
                  onOpenChange={(open) => {
                    if (!open) {
                      onEditingDeadlineIdChange(null);
                    }
                  }}
                  format="DD.MM.YYYY"
                  placeholder={t('row.pickDate')}
                  style={{ width: '200px' }}
                />
              </div>
            )}
          </div>
        </div>
        <Button
          type="text"
          icon={<SearchOutlined />}
          onClick={(e) => {
            // Останавливаем всплытие, чтобы не срабатывал onClick родительского div
            e.stopPropagation();
            handleOpenDetailsModal();
          }}
          style={{
            padding: '4px 8px',
            minWidth: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        />

        {/* Меню действий с вопросом */}
        {questionActionsMenuIssueId === issue.id && !issue.isTemporary && (() => {
          // Проверяем, является ли задача ORIGIN в текущем проекте
          const currentLink = issue.projectLinks?.find(link => link.project_id === projectId);
          const isOriginIssue = currentLink?.link_type === 'ORIGIN';

          return (
            <QuestionActionsMenu
              isOpen={true}
              onClose={() => onQuestionActionsMenuOpen(null)}
              onAdopt={() => onCreateSubQuestion(issue.id)}
              onEscalate={() => onEscalate(issue.id)}
              onDelegate={() => onDelegate(issue.id)}
              onShare={() => onShare(issue.id)}
              onMarkAsBug={() => onMarkAsBug(issue.id)}
              onMarkAsRoutine={() => onMarkAsRoutine(issue.id)}
              onUnlink={() => {
                // Вызываем onRemoveIssue для отвязки задачи от проекта
                if (onRemoveIssue) {
                  onRemoveIssue(issue.id);
                }
              }}
              onDelete={() => {
                // Вызываем onRemoveIssue для удаления задачи (soft delete)
                if (onRemoveIssue) {
                  onRemoveIssue(issue.id);
                }
              }}
              isOriginIssue={isOriginIssue}
              issueType={issue.issue_type}
            />
          );
        })()}
      </div>

      {/* Столбцы дат */}
      {columnHeaders.slice(1).map((header, index, visibleHeaders) => {
        const isLastColumn = index === visibleHeaders.length - 1;
        const cellKey = `${issue.id}-${header.date}`;

        // Скрываем колонку если она в hiddenColumns
        if (header.date === 'last' && hiddenColumns.has('last')) {
          return null;
        }
        if (header.date === 'today' && hiddenColumns.has('today')) {
          return null;
        }

        const cellValue = getCellTextUtil(issue, header.date, todayStr, textareaRefs.current);
        const highlight = getCellHighlightUtil(issue, header.date, todayStr);
        const statusType = getCellStatusTypeUtil(issue, header.date, todayStr);
        const backgroundColor = getStatusColor(statusType);
        const borderColor = getStatusBorderColor(statusType);
        const isQuestionEmpty = !issue.question?.trim();

        // Для колонки "Последний комментарий" получаем дату последнего комментария
        const lastCommentDate = header.date === 'last' ? getPreviousComment(issue, todayStr)?.date : null;
        const textareaElement = textareaRefs.current[`${issue.id}-${header.date}`];
        const isFocused = document.activeElement === textareaElement;

        // Get the correct update ID for this cell (moved earlier for use in onChange handler)
        let update = null;
        if (header.date === 'last') {
          // For 'last' column, get the previous comment
          update = getPreviousCommentByDate(issue, todayStr);
        } else {
          update = findUpdateByColumn(issue, header.date, todayStr);
        }
        const updateId = update?.id;

        // Проверяем если ячейка "Предыдущие комментарии" пустая
        // Если есть originalComment, значит изначально был текст - не делаем disable
        const hasOriginalContent = update?.originalComment !== undefined;
        const isPreviousCommentsEmpty = header.date === 'last' && !cellValue.trim() && !hasOriginalContent;

        // Проверяем для рутинных вопросов: если нет ответственных, блокируем новые апдейты
        const isRoutineWithoutResponsibles = issue.issue_type === 'ROUTINE' &&
          (!issue.responsibles || issue.responsibles.length === 0) &&
          !update; // Блокируем только создание новых апдейтов, не редактирование существующих

        // Проверяем если ячейка дизейбленая (пустая тема или нет предыдущих комментариев или рутина без ответственных)
        const isCellDisabled = isQuestionEmpty || isPreviousCommentsEmpty || isRoutineWithoutResponsibles;

        // Проверяем, может ли пользователь редактировать этот конкретный комментарий
        const canEditThisCell = canEditThisComment(update?.author?.id);

        return (
          <div
            key={`${issue.id}-${header.label}`}
            style={{
              ...(getColumnWidth(header.date) !== undefined
                ? { width: `${getColumnWidth(header.date)}px`, flexShrink: 0 }
                : { flex: 1, minWidth: 0 }
              ),
              borderRight: isLastColumn ? 'none' : '1px solid #d9d9d9',
              borderTop: issue.parent_id ? '1px solid #d9d9d9' : 'none',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              padding: '8px',
              backgroundColor: isCellDisabled ? '#f5f5f5' : (highlight === 'yellow' ? '#fffbe6' : '#fff'),
              cursor: isCellDisabled ? 'not-allowed' : (canEditThisCell ? 'text' : 'default'),
              borderLeft: 'none',
              opacity: isCellDisabled ? 0.5 : 1,
              position: 'relative',
            }}
            onClick={(e) => {
              if (!isCellDisabled && canEditThisCell) {
                const cellKey = `${issue.id}-${header.date}`;
                onEditingCellChange(cellKey);
                setTimeout(() => {
                  const textarea = textareaRefs.current[cellKey];
                  if (textarea) {
                    textarea.focus();
                    // НЕ перемещаем курсор здесь - это делается в onFocus на textarea
                  }
                }, 0);
              }
            }}
            onMouseEnter={() => {
              const cellKey = `${issue.id}-${header.date}`;
              onHoverCellChange(cellKey);
            }}
            onMouseLeave={() => {
              onHoverCellChange(null);
            }}
          >
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '4px', position: 'relative' }}>
              {/* Показываем текст когда не редактируем и есть содержимое */}
              {editingCellKey !== `${issue.id}-${header.date}` && cellValue.trim() && (
                <div style={{
                  padding: '8px',
                  fontSize: '16px',
                  lineHeight: '1.5',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  cursor: 'text',
                  position: 'relative',
                  width: '100%',
                }}>
                  {cellValue}
                  {header.date !== 'today' && header.date !== 'snapshot' && (
                    <span style={{ color: '#999', fontSize: '12px', marginLeft: '4px' }}>
                      ({header.date === 'last' ? getDisplayDate(getPreviousComment(issue, todayStr)) : header.date})
                    </span>
                  )}
                  {header.date === 'snapshot' && cellValue.trim() && (
                    <span style={{ color: '#999', fontSize: '12px', marginLeft: '4px' }}>
                      ({getDisplayDate(issue.updates[0] || null)})
                    </span>
                  )}
                  {header.date === 'today' && cellValue.trim() && (
                    <span style={{ color: '#999', fontSize: '12px', marginLeft: '4px' }}>
                      ({getDisplayDate(getUpdateForColumn(issue, header.date, todayStr) || null)})
                    </span>
                  )}

                  {/* Plus icon for 'today' column only - appendCommentForToday button */}
                  {header.date === 'today' && cellValue.trim() && canEditThisCell && (
                    <div
                      style={{
                        position: 'absolute',
                        top: '50%',
                        right: '-25px',
                        transform: 'translateY(-50%)',
                        pointerEvents: 'auto',
                        zIndex: 1,
                      }}
                      onMouseEnter={() => setHoveredPlusButton(true)}
                      onMouseLeave={() => setHoveredPlusButton(false)}
                    >
                      <Button
                        type="text"
                        size="large"
                        icon={<PlusOutlined />}
                        onClick={(e) => {
                          e.stopPropagation();
                          onAppendCommentForToday(issue.id);
                        }}
                        style={{
                          padding: '0',
                          minWidth: '34px',
                          height: '34px',
                          width: '34px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: '50%',
                          fontSize: '16px',
                          color: '#fff',
                          border: 'none',
                          backgroundColor: 'rgb(38 151 255 / 77%)',
                          opacity: hoveredPlusButton ? 1 : (hoveredCellKey === cellKey ? 0.5 : 0),
                          transition: 'opacity 0.2s ease',
                          cursor: 'pointer',
                          pointerEvents: 'auto',
                        }}
                        title={t('row.addTodayComment')}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Показываем плейсхолдер когда пусто и не редактируем */}
              {editingCellKey !== `${issue.id}-${header.date}` && !cellValue.trim() && (
                <div style={{
                  color: '#999',
                  fontSize: '14px',
                  fontStyle: 'italic',
                  padding: '8px',
                  width: '100%',
                }}>
                  Нет комментариев
                </div>
              )}

              {/* Показываем textarea когда в фокусе */}
              {editingCellKey === `${issue.id}-${header.date}` && (
                <Input.TextArea
                  disabled={isCellDisabled}
                  ref={(el) => {
                    if (el) textareaRefs.current[`${issue.id}-${header.date}`] = el?.resizableTextArea?.textArea || null;
                  }}
                  value={cellValue}
                  onChange={(e) => {
                    onCellChange(issue.id, header.date, e.target.value, updateId);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      const cellKey = `${issue.id}-${header.date}`;
                      // Вызываем единую функцию расфокуса, которая обработает и textarea, и ячейку
                      handleTextareaBlur(cellKey, false);
                    }
                  }}
                  onPaste={(e) => {
                    onPaste(e, issue.id, header.date);
                  }}
                  onBlur={() => {
                    const cellKey = `${issue.id}-${header.date}`;
                    // Вызываем единую функцию расфокуса (из blur события)
                    handleTextareaBlur(cellKey, true);
                  }}
                  autoSize={{ minRows: 1 }}
                  style={{
                    border: 'none',
                    outline: 'none',
                    width: '100%',
                    padding: '8px',
                    fontSize: '16px',
                    resize: 'none',
                    backgroundColor: 'transparent',
                    lineHeight: '1.5',
                  }}
                  onMouseDown={(e) => {
                    // Запоминаем, был ли фокус уже на этом элементе ДО клика
                    const textarea = e.target as HTMLTextAreaElement;
                    const hadFocus = document.activeElement === textarea;
                    (textarea as any).__hadFocusBeforeClick = hadFocus;
                  }}
                  onFocus={(e) => {
                    e.target.style.outline = 'none';
                    e.target.style.boxShadow = 'none';

                    // Перемещаем курсор в конец только если фокус пришёл извне
                    // undefined или false означают, что фокуса не было - нужно переместить курсор
                    // true означает, что фокус уже был - НЕ перемещаем курсор
                    const hadFocusBeforeClick = (e.target as any).__hadFocusBeforeClick === true;

                    if (!hadFocusBeforeClick) {
                      setTimeout(() => {
                        e.target.selectionStart = e.target.value.length;
                        e.target.selectionEnd = e.target.value.length;
                      }, 0);
                    }
                  }}
                />
              )}

              {/* Ответственные и статус - показываются всегда */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', paddingLeft: '8px', marginTop: '4px', flexWrap: 'wrap', width: '100%' }}>
                {(() => {
                  // Get the actual update for this cell
                  const update = header.date === 'last'
                    ? getPreviousComment(issue, todayStr)
                    : header.date === 'snapshot'
                    ? issue.updates[0]
                    : getUpdateForColumn(issue, header.date, todayStr);
                  const updateId = update?.id;

                  const responsibles = getCellResponsiblesUtil(issue, header.date, todayStr);
                  const cellKey = `${issue.id}-${header.date}`;
                  const isEditingResponsible = editingResponsibleCellKey === cellKey;
                  // FIX: Берем statusType напрямую из update, а не через поиск по дате
                  const statusType = update?.statusType;
                  const statusInfo = getStatusInfo(statusType);
                  const IconComponent = statusInfo.icon;

                  return (
                    <>
                      {/* Кружок со статусом в начале */}
                      {statusType && (
                        <div data-status-menu="true">
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              if (canEditThisCell) {
                                onStatusMenuOpen(statusMenuCellKey === cellKey ? null : cellKey);
                              }
                            }}
                            style={{
                              width: '20px',
                              height: '20px',
                              borderRadius: '50%',
                              backgroundColor: statusInfo.bgColor,
                              border: `2px solid ${statusInfo.borderColor}`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              cursor: canEditThisCell ? 'pointer' : 'default',
                              opacity: statusType === 'BACKLOG' ? (hoveredCellKey === cellKey ? 1 : 0.15) : 1,
                              transition: 'opacity 0.2s ease',
                            }}
                            title={statusInfo.label}
                            data-status-menu="true"
                          >
                            <IconComponent style={{ fontSize: '10px', color: statusInfo.iconColor }} />
                          </div>
                        </div>
                      )}

                      {/* Бадж срока (due_date) из комментария или кнопка для добавления */}
                      {update && (
                        <>
                          {update.due_date ? (
                            <div
                              onClick={(e) => {
                                e.stopPropagation();
                                if (canEditThisCell) {
                                  onCommentDeadlineEditingChange(cellKey);
                                }
                              }}
                              style={{
                                padding: '2px 8px',
                                borderRadius: '10px',
                                backgroundColor: '#fff',
                                border: '1px solid #d9d9d9',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: canEditThisCell ? 'pointer' : 'default',
                              }}
                              title={canEditThisCell ? t('row.changeCommentDue') : t('row.commentDue')}
                            >
                              <span style={{ fontSize: '11px', fontWeight: 500, color: '#666', whiteSpace: 'nowrap' }}>
                                Срок: {dayjs(update.due_date).format('DD.MM.YYYY')}
                              </span>
                            </div>
                          ) : canEditThisCell ? (
                            <Button
                              type="text"
                              size="small"
                              icon={<CalendarOutlined />}
                              onClick={(e) => {
                                e.stopPropagation();
                                onCommentDeadlineEditingChange(cellKey);
                              }}
                              style={{
                                padding: '2px',
                                minWidth: '20px',
                                height: '20px',
                                width: '20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: '50%',
                                fontSize: '12px',
                                color: '#fff',
                                border: 'none',
                                backgroundColor: '#1890ff',
                                opacity: hoveredCellKey === cellKey ? 1 : 0.15,
                                transition: 'opacity 0.2s ease',
                              }}
                              title={t('row.setCommentDue')}
                            />
                          ) : null}
                        </>
                      )}

                      {/* Поле поиска или кнопка добавления */}
                      {isEditingResponsible ? (
                        <div style={{ position: 'relative', width: '200px', flexShrink: 0 }}>
                          <Input
                            autoFocus
                            placeholder={t('responsibles.searchPlaceholder')}
                            value={responsibleSearchInput}
                            onChange={(e) => {
                              onResponsibleSearchChange(e.target.value, issue.id, header.date);
                            }}
                            onKeyDown={async (e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (selectedResponsibleIndex >= 0 && selectedResponsibleIndex < responsibleSearchResults.length) {
                                  const user = responsibleSearchResults[selectedResponsibleIndex];
                                  await onResponsibleSearchSelect(issue.id, updateId, user);
                                  onResponsibleEditingChange(null);
                                  // Prevent status menu from opening
                                  onStatusMenuOpen(null);
                                  onEditingCellChange(null);
                                }
                              } else if (e.key === 'Escape') {
                                e.preventDefault();
                                onResponsibleEditingChange(null);
                              }
                            }}
                            onBlur={() => {
                              // Cancel any previous timeout
                              if (blurTimeoutRef.current) {
                                clearTimeout(blurTimeoutRef.current);
                              }
                              // Set new timeout
                              blurTimeoutRef.current = setTimeout(() => {
                                onResponsibleEditingChange(null);
                              }, 100);
                            }}
                            style={{
                              backgroundColor: 'transparent',
                              border: 'none',
                              outline: 'none',
                              boxShadow: 'none',
                              borderRadius: '0',
                              padding: '0',
                              margin: '0',
                              width: '100%',
                            }}
                          />

                          {responsibleSearchResults.length > 0 && (
                            <div
                              style={{
                                position: 'absolute',
                                top: '100%',
                                left: 0,
                                right: 0,
                                backgroundColor: '#fff',
                                border: '1px solid #d9d9d9',
                                borderRadius: '4px',
                                marginTop: '4px',
                                zIndex: 1000,
                                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                maxHeight: '200px',
                                overflowY: 'auto',
                              }}
                            >
                              {responsibleSearchResults.map((user: any, index: number) => (
                                <div
                                  key={user.id}
                                  onMouseDown={async (e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    await onResponsibleSearchSelect(issue.id, updateId, user);
                                    // Close the search after successful selection
                                    onResponsibleEditingChange(null);
                                    // Prevent status menu from opening
                                    onStatusMenuOpen(null);
                                    onEditingCellChange(null);
                                  }}
                                  style={{
                                    padding: '8px 12px',
                                    cursor: 'pointer',
                                    borderBottom: '1px solid #f0f0f0',
                                    backgroundColor: '#fff',
                                  }}
                                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#e6f7ff')}
                                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fff')}
                                >
                                  <div style={{ fontWeight: 500, fontSize: '14px' }}>{user.name}</div>
                                  <div style={{ fontSize: '12px', color: '#999' }}>@{user.account}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          {/* Показываем кнопку добавления ответственного только если есть комментарий и есть права */}
                          {update && canEditThisCell && (
                            <Button
                              type="text"
                              size="small"
                              icon={<UserAddOutlined />}
                              onClick={(e) => {
                                e.stopPropagation();
                                // Cancel blur timeout when opening new cell
                                if (blurTimeoutRef.current) {
                                  clearTimeout(blurTimeoutRef.current);
                                  blurTimeoutRef.current = null;
                                }
                                onResponsibleEditingChange(cellKey);
                              }}
                              style={{
                                padding: '2px',
                                minWidth: '20px',
                                height: '20px',
                                width: '20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: '50%',
                                fontSize: '12px',
                                color: '#fff',
                                border: 'none',
                                backgroundColor: '#1890ff',
                                opacity: hoveredCellKey === cellKey ? 1 : 0.15,
                                transition: 'opacity 0.2s ease',
                            }}
                            title={t('responsibles.add')}
                          />
                          )}
                        </>
                      )}

                      {/* Показываем выбранных ответственных */}
                      {responsibles.map((responsible) => (
                        <div key={responsible.id} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '12px', color: '#666', whiteSpace: 'nowrap' }}>{responsible.name}</span>
                          {canEditThisCell && (
                            <Button
                              type="text"
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRemoveResponsible(issue.id, updateId, responsible.id);
                              }}
                              style={{ padding: '0 4px', minWidth: 'auto', height: 'auto', color: '#999' }}
                            >
                              ✕
                            </Button>
                          )}
                        </div>
                      ))}
                    </>
                  );
                })()}
              </div>

              {/* DatePicker для установки due_date комментария */}
              {(() => {
                const cellKey = `${issue.id}-${header.date}`;
                const update = header.date === 'last'
                  ? getPreviousComment(issue, todayStr)
                  : header.date === 'snapshot'
                  ? issue.updates[0]
                  : getUpdateForColumn(issue, header.date, todayStr);
                const updateId = update?.id;

                return editingCommentDeadlineCellKey === cellKey && updateId && (
                  <div
                    style={{ position: 'absolute', zIndex: 10000, top: '100%', left: '8px', marginTop: '4px' }}
                    onClick={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <DatePicker
                      autoFocus
                      open
                      allowClear
                      value={update?.due_date ? dayjs(update.due_date) : null}
                      onChange={async (date) => {
                        if (updateId) {
                          const dateStr = date ? date.format('YYYY-MM-DD') : null;
                          await onCommentDeadlineChange(issue.id, updateId, dateStr);
                        }
                      }}
                      onOpenChange={(open) => {
                        if (!open) {
                          onCommentDeadlineEditingChange(null);
                        }
                      }}
                      format="DD.MM.YYYY"
                      placeholder={t('row.pickDate')}
                      style={{ width: '200px' }}
                    />
                  </div>
                );
              })()}
            </div>

            {/* Меню выбора статуса - горизонтальное, позиционируется относительно ячейки */}
            {(() => {
              const cellKey = `${issue.id}-${header.date}`;
              const statusType = getCellStatusTypeUtil(issue, header.date, todayStr);
              const cellValue = getCellTextUtil(issue, header.date, todayStr, textareaRefs.current);
              let update = null;
              if (header.date === 'last') {
                update = getPreviousCommentByDate(issue, todayStr);
              } else {
                update = findUpdateByColumn(issue, header.date, todayStr);
              }
              const updateId = update?.id;

              // Определяем доступные статусы: для не-ORIGIN проектов убираем DONE и CLOSED
              const currentProjectLink = issue.projectLinks?.find(link => link.project_id === projectId);
              const isOriginProject = currentProjectLink?.link_type === 'ORIGIN';
              const availableStatuses = isOriginProject
                ? (['BACKLOG', 'PROGRESS', 'FROZEN', 'REVIEW', 'TEST', 'DONE', 'CLOSED'] as const)
                : (['BACKLOG', 'PROGRESS', 'FROZEN', 'REVIEW', 'TEST'] as const);

              // Показываем меню только если есть текст в ячейке
              return statusMenuCellKey === cellKey && cellValue.trim() && (
                <div
                  data-status-menu="true"
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    backgroundColor: '#fff',
                    border: 0,
                    borderRadius: '8px',
                    zIndex: 999999,
                    boxShadow: 'rgb(255 255 255) 0px 0px 15px 16px',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'row',
                    gap: '8px',
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onMouseDown={(e) => {
                    // Предотвращаем blur на textarea при клике на меню статусов
                    e.preventDefault();
                  }}
                >
                  {availableStatuses.map((st) => {
                    const stInfo = getStatusInfo(st as StatusType);
                    const StIcon = stInfo.icon;
                    return (
                      <div
                        key={st}
                        onMouseDown={(e) => {
                          e.preventDefault(); // Предотвращаем blur textarea
                          e.stopPropagation();
                        }}
                        onClick={async (e) => {
                          e.stopPropagation();

                          // Проверяем, новый ли комментарий (временный ID)
                          const isNewComment = updateId?.startsWith('temp-');

                          if (isNewComment) {
                            // Для нового комментария: сохраняем выбранный статус в data-атрибуте textarea
                            const textarea = textareaRefs.current[cellKey];
                            if (textarea) {
                              (textarea as any).__pendingStatusType = st;
                            }
                            onStatusMenuOpen(null);
                            // Вызываем blur для сохранения с новым статусом
                            handleTextareaBlur(cellKey, false);
                          } else {
                            // Для существующего комментария: обновляем статус
                            await onStatusChange(issue.id, updateId, st as StatusType);
                            onStatusMenuOpen(null);
                            handleTextareaBlur(cellKey, false);
                          }
                        }}
                        style={{
                          padding: '8px',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: '6px',
                          backgroundColor: statusType === st ? '#e6f7ff' : '#fff',
                          borderRadius: '6px',
                          width: '80px',
                          transition: 'all 0.2s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = statusType === st ? '#bae7ff' : '#f5f5f5';
                          e.currentTarget.style.transform = 'scale(1.05)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = statusType === st ? '#e6f7ff' : '#fff';
                          e.currentTarget.style.transform = 'scale(1)';
                        }}
                      >
                        <div
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: stInfo.bgColor,
                            border: `3px solid ${stInfo.borderColor}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <StIcon style={{ fontSize: '16px', color: stInfo.iconColor }} />
                        </div>
                        <span style={{ fontSize: '10px', whiteSpace: 'nowrap', textAlign: 'center', fontWeight: statusType === st ? '600' : '400' }}>{stInfo.label}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        );
      })}

      {/* Модалка с полной историей комментариев */}
      {isDetailsModalOpen && (
        <Modal
          title={`Вопрос: ${issue.question}`}
          open={isDetailsModalOpen}
          onCancel={() => {
            setIsDetailsModalOpen(false);
            setFullIssueData(null);
          }}
          width={700}
          footer={[
            <Button key="close" onClick={() => {
              setIsDetailsModalOpen(false);
              setFullIssueData(null);
            }}>
              Закрыть
            </Button>,
          ]}
        >
          {loadingFullIssue ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <div>{t('common.loading')}</div>
            </div>
          ) : fullIssueData ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Информация о вопросе */}
              <div>
                <div style={{ marginBottom: '8px' }}>
                  <strong>ID:</strong> {fullIssueData.id}
                </div>
                <div style={{ marginBottom: '8px' }}>
                  <strong>{t('stats.number')}:</strong> #{fullIssueData.number}
                </div>
                <div style={{ marginBottom: '8px' }}>
                  <strong>{t('stats.dueDate')}:</strong> {fullIssueData.due_date}
                </div>
                {fullIssueData.parent_id && (
                  <div style={{ marginBottom: '8px' }}>
                    <strong>{t('stats.parentIssue')}:</strong> {fullIssueData.parent_id}
                  </div>
                )}

                {/* Связи с проектами */}
                {fullIssueData.projectLinks && fullIssueData.projectLinks.length > 1 && (() => {
                  // Показывать блок только если есть связи кроме ORIGIN
                  const hasNonOriginLinks = fullIssueData.projectLinks.some(link => link.link_type !== 'ORIGIN');
                  if (!hasNonOriginLinks) return null;

                  return (
                    <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
                      <div style={{ fontWeight: 'bold', marginBottom: '8px' }}>{t('stats.projectLinks')}:</div>
                      {(() => {
                        const originLink = fullIssueData.projectLinks.find(link => link.link_type === 'ORIGIN');
                        const escalatedLinks = fullIssueData.projectLinks.filter(link => link.link_type === 'ESCALATED');
                        const delegatedLinks = fullIssueData.projectLinks.filter(link => link.link_type === 'DELEGATED');
                        const sharedLinks = fullIssueData.projectLinks.filter(link => link.link_type === 'SHARED');

                      // Формат номера задачи: PROJECT-28
                      const formatIssueCode = (link: any) => {
                        const code = link.project_code || link.project_id;
                        return link.number ? `${code}-${link.number}` : code;
                      };

                      return (
                        <>
                          {/* ЭСКАЛАЦИЯ */}
                          {escalatedLinks.length > 0 && (
                            <>
                              {escalatedLinks.some(link => link.project_id !== projectId) && (
                                <div style={{ marginBottom: '8px' }}>
                                  <span style={{ color: '#ff4d4f', marginRight: '8px' }}>↑</span>
                                  <strong>{t('stats.escalatedTo')}:</strong>
                                  <ul style={{ margin: '4px 0 0 24px', paddingLeft: 0, listStyle: 'none' }}>
                                    {escalatedLinks
                                      .filter(link => link.project_id !== projectId)
                                      .map(link => (
                                        <li key={link.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                                          <span>
                                            • {link.project_name || link.project_code || link.project_id}
                                            {link.number && (
                                              <span style={{ marginLeft: '8px', color: '#888', fontFamily: 'monospace' }}>
                                                ({formatIssueCode(link)})
                                              </span>
                                            )}
                                          </span>
                                          <Button
                                            type="link"
                                            danger
                                            size="small"
                                            icon={<DeleteOutlined />}
                                            onClick={() => handleRemoveProjectLink(link.project_id, link.project_name || link.project_code || link.project_id)}
                                            style={{ padding: '0 4px' }}
                                          >
                                            Убрать связь
                                          </Button>
                                        </li>
                                      ))}
                                  </ul>
                                </div>
                              )}

                              {/* Показываем "Эскалирована из" только если текущий проект имеет ESCALATED связь */}
                              {fullIssueData.projectLinks.find(l => l.project_id === projectId && l.link_type === 'ESCALATED') && originLink && (
                                <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                  <div>
                                    <span style={{ color: '#fa8c16', marginRight: '8px' }}>↓</span>
                                    <strong>{t('row.escalatedFrom')}:</strong>{' '}
                                    {originLink.project_name || originLink.project_code || originLink.project_id}
                                    {originLink.number && (
                                      <span style={{ marginLeft: '8px', color: '#888', fontFamily: 'monospace' }}>
                                        ({formatIssueCode(originLink)})
                                      </span>
                                    )}
                                  </div>
                                  <Button
                                    type="link"
                                    danger
                                    size="small"
                                    icon={<DeleteOutlined />}
                                    onClick={() => handleRemoveProjectLink(projectId, fullIssueData.projectLinks?.find(l => l.project_id === projectId)?.project_name || 'текущего проекта')}
                                    style={{ padding: '0 4px' }}
                                  >
                                    Убрать связь
                                  </Button>
                                </div>
                              )}
                            </>
                          )}

                          {/* ДЕЛЕГИРОВАНИЕ */}
                          {delegatedLinks.length > 0 && (
                            <>
                              {delegatedLinks.some(link => link.project_id !== projectId) && (
                                <div style={{ marginBottom: '8px' }}>
                                  <span style={{ color: '#1890ff', marginRight: '8px' }}>↓</span>
                                  <strong>{t('stats.delegatedTo')}:</strong>
                                  <ul style={{ margin: '4px 0 0 24px', paddingLeft: 0, listStyle: 'none' }}>
                                    {delegatedLinks
                                      .filter(link => link.project_id !== projectId)
                                      .map(link => (
                                        <li key={link.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                                          <span>
                                            • {link.project_name || link.project_code || link.project_id}
                                            {link.number && (
                                              <span style={{ marginLeft: '8px', color: '#888', fontFamily: 'monospace' }}>
                                                ({formatIssueCode(link)})
                                              </span>
                                            )}
                                          </span>
                                          <Button
                                            type="link"
                                            danger
                                            size="small"
                                            icon={<DeleteOutlined />}
                                            onClick={() => handleRemoveProjectLink(link.project_id, link.project_name || link.project_code || link.project_id)}
                                            style={{ padding: '0 4px' }}
                                          >
                                            Убрать связь
                                          </Button>
                                        </li>
                                      ))}
                                  </ul>
                                </div>
                              )}

                              {/* Показываем "Делегирована из" только если текущий проект имеет DELEGATED связь */}
                              {fullIssueData.projectLinks.find(l => l.project_id === projectId && l.link_type === 'DELEGATED') && originLink && (
                                <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                  <div>
                                    <span style={{ color: '#52c41a', marginRight: '8px' }}>↑</span>
                                    <strong>{t('row.delegatedFrom')}:</strong>{' '}
                                    {originLink.project_name || originLink.project_code || originLink.project_id}
                                    {originLink.number && (
                                      <span style={{ marginLeft: '8px', color: '#888', fontFamily: 'monospace' }}>
                                        ({formatIssueCode(originLink)})
                                      </span>
                                    )}
                                  </div>
                                  <Button
                                    type="link"
                                    danger
                                    size="small"
                                    icon={<DeleteOutlined />}
                                    onClick={() => handleRemoveProjectLink(projectId, fullIssueData.projectLinks?.find(l => l.project_id === projectId)?.project_name || 'текущего проекта')}
                                    style={{ padding: '0 4px' }}
                                  >
                                    Убрать связь
                                  </Button>
                                </div>
                              )}
                            </>
                          )}

                          {/* РАСШИРЕНИЕ */}
                          {sharedLinks.length > 0 && (
                            <div style={{ marginBottom: '8px' }}>
                              <span style={{ color: '#52c41a', marginRight: '8px' }}>↔</span>
                              <strong>{t('stats.sharedTo')}:</strong>
                              <ul style={{ margin: '4px 0 0 24px', paddingLeft: 0, listStyle: 'none' }}>
                                {sharedLinks.map(link => (
                                  <li key={link.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                                    <span>
                                      • {link.project_name || link.project_code || link.project_id}
                                      {link.number && (
                                        <span style={{ marginLeft: '8px', color: '#888', fontFamily: 'monospace' }}>
                                          ({formatIssueCode(link)})
                                        </span>
                                      )}
                                    </span>
                                    <Button
                                      type="link"
                                      danger
                                      size="small"
                                      icon={<DeleteOutlined />}
                                      onClick={() => handleRemoveProjectLink(link.project_id, link.project_name || link.project_code || link.project_id)}
                                      style={{ padding: '0 4px' }}
                                    >
                                      Убрать связь
                                    </Button>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </>
                      );
                    })()}
                    </div>
                  );
                })()}
              </div>

              {/* График динамики вопроса */}
              <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '16px' }}>
                <h4 style={{ marginBottom: '12px', fontWeight: 600 }}>{t('stats.dynamics')}</h4>
                <IssueChartPanel updates={fullIssueData.updates || []} />
              </div>

              {/* История комментариев */}
              <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '16px' }}>
                <h4 style={{ marginBottom: '12px', fontWeight: 600 }}>{t('stats.commentHistory')}</h4>
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {!fullIssueData.updates || fullIssueData.updates.length === 0 ? (
                    <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>
                      Нет комментариев
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {[...fullIssueData.updates]
                        .sort((a, b) => {
                          // Сортируем от новых к старым по createdAt (включая время)
                          const dateA = a.createdAt ? new Date(a.createdAt) : (a.date === 'today' ? new Date() : new Date(a.date));
                          const dateB = b.createdAt ? new Date(b.createdAt) : (b.date === 'today' ? new Date() : new Date(b.date));
                          return dateB.getTime() - dateA.getTime();
                        })
                        .map((update, index) => {
                          const statusInfo = getStatusInfo(update.statusType);
                          return (
                            <div
                              key={index}
                              style={{
                                padding: '12px',
                                backgroundColor: '#f5f5f5',
                                borderRadius: '4px',
                                borderLeft: `4px solid ${statusInfo.borderColor}`,
                              }}
                            >
                              <div
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  marginBottom: '8px',
                                }}
                              >
                                <span style={{ fontWeight: 'bold', fontSize: '14px' }}>
                                  {update.date === 'today' ? todayStr : update.date}
                                </span>
                                <span
                                  style={{
                                    fontSize: '12px',
                                    padding: '2px 8px',
                                    backgroundColor: '#fff',
                                    borderRadius: '3px',
                                  }}
                                >
                                  {statusInfo.label}
                                </span>
                              </div>
                              <p style={{ margin: 0, whiteSpace: 'pre-wrap', marginBottom: '8px' }}>
                                {update.comment}
                                {update.author && (
                                  <span style={{ fontWeight: 'bold', color: '#1890ff', marginLeft: '8px' }}>
                                    (с) {update.author.name}
                                  </span>
                                )}
                                {/* Показываем проект только если комментарий создан НЕ в ORIGIN проекте */}
                                {update.project_id && update.projectInfo && update.project_id !== (() => {
                                  const originLink = issue.projectLinks?.find(link => link.link_type === 'ORIGIN');
                                  return originLink?.project_id;
                                })() && (
                                  <span style={{ fontSize: '11px', color: '#666', marginLeft: '8px', backgroundColor: '#e6f7ff', padding: '2px 6px', borderRadius: '3px' }}>
                                    из {update.projectInfo.code}
                                  </span>
                                )}
                              </p>
                              {update.due_date && (
                                <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>
                                  Срок: {new Date(update.due_date).toLocaleDateString('ru-RU')}
                                </div>
                              )}
                              {update.responsibles && update.responsibles.length > 0 && (
                                <div style={{ fontSize: '12px', color: '#666' }}>
                                  Ответственные: {update.responsibles.map(r => r.name).join(', ')}
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </Modal>
      )}
    </DraggableIssueRow>
  );
};

export default IssueTableRow;
