// SPDX-License-Identifier: AGPL-3.0-only

import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button, Spin, DatePicker, Tag, Avatar, Modal } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { issueAPI, issueUpdateAPI, userAPI, projectMemberAPI } from '../services/api';
import { IssueTableRow } from './IssueTableRow';
import CommandAutocomplete from './CommandAutocomplete';
import ColumnVisibilityMenu from './ColumnVisibilityMenu';
import PermissionGate from './PermissionGate';
import EscalateModal from './EscalateModal';
import ShareModal from './ShareModal';
import DelegateModal from './DelegateModal';
import { parseCommand, getCommandSuggestions } from '../utils/commandParser';
import { CompanyRole, ProjectPermission } from '../types';
import { getTodayDateString, normalizeDateToUse } from '../utils/dateUtils';
import { useAuthStore } from '../stores/authStore';
import { findUpdateByColumn } from '../utils/updateLogic';
import {
  updateIssueQuestion,
  updateIssueUpdateByDate,
  updateIssueUpdateById,
  removeIssueUpdate,
} from '../utils/issueUpdaters';
import { useIssueHandlers } from '../hooks/useIssueHandlers';
import { useTableUIState } from '../hooks/useTableUIState';
import { useDragAndDropHandlers } from '../hooks/useDragAndDropHandlers';
import { useColumnManagement } from '../hooks/useColumnManagement';
import { useMenuKeyboardControl } from '../hooks/useMenuKeyboardControl';
import { useFocusOnNewIssue } from '../hooks/useFocusOnNewIssue';
import {
  getCellText as getCellTextUtil,
  getCellHighlight as getCellHighlightUtil,
  getCellStatusType as getCellStatusTypeUtil,
  getCellResponsibles as getCellResponsiblesUtil,
  getPreviousComment,
  getStatusColor,
  getStatusBorderColor,
  getStatusInfo,
  getUpdateForColumn,
} from '../utils/cellRenderers';
import type { ProjectColumn, Issue, DailyUpdate, StatusType } from '../types';
import { App as AntApp } from 'antd';

interface ColumnHeader {
  date: string | null;
  label: string;
}

interface ProjectPathItem {
  id: string;
  name: string;
}

interface IssueTableContainerProps {
  issues: Issue[];
  projectCode: string;
  projectId: string;
  projectName: string;
  projectParentId?: string | null;
  projectCompanyId?: string | null;
  projectPath?: ProjectPathItem[];
  projectColumns: ProjectColumn[];
  hiddenColumns: Set<string>;
  userPermission: ProjectPermission | null;
  setHiddenColumns: React.Dispatch<React.SetStateAction<Set<string>>>;
  setIssues: React.Dispatch<React.SetStateAction<Issue[]>>;
  readOnly?: boolean;
  onDateFilterSearch?: (filters: { createdFrom?: string | null; createdTo?: string | null; dueFrom?: string | null; dueTo?: string | null }) => void;
}

export const IssueTableContainer: React.FC<IssueTableContainerProps> = ({
  issues,
  projectCode,
  projectId,
  projectName,
  projectParentId = null,
  projectCompanyId = null,
  projectPath = [],
  projectColumns,
  hiddenColumns,
  userPermission,
  setHiddenColumns,
  setIssues,
  readOnly = false,
  onDateFilterSearch,
}) => {
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const currentUser = useAuthStore((state) => state.user);

  // Get today's date once for use everywhere
  const todayStr = getTodayDateString();

  // Check if user can add/edit comments based on permission
  // null means user is not explicitly a project member, but may have access via company role (ADMIN/OWNER)
  // So we only block VIEWER explicitly
  const canAddComment = userPermission !== ProjectPermission.VIEWER;
  const canEditComment = userPermission !== ProjectPermission.VIEWER;

  // Handlers for issue mutations
  const {
    handleSetResponsible,
    handleChangeStatus,
    handleRemoveResponsible,
    handleSetIssueResponsible,
    handleRemoveIssueResponsible,
  } = useIssueHandlers({
    issues,
    setIssues,
    message,
  });

  // UI State consolidation
  const {
    state: uiState,
    showAutocomplete,
    hideAutocomplete,
    setActiveCellKey,
    setCursorPos,
    startEditCell,
    startEditDeadline,
    startEditResponsible,
    stopEditing,
    setResponsibleSearchInput,
    setResponsibleSearchResults,
    setSelectedResponsibleIndex,
    setHoveredCellKey,
    setHoverTableHeader,
    setHoverButton,
    showStatusMenu,
    hideStatusMenu,
    showQuestionActionsMenu,
    hideQuestionActionsMenu,
    selectIssue,
    showAddIssueRow,
    hideAddIssueRow,
    setFocusIssueId,
    setDragListener,
    removeDragListener,
  } = useTableUIState();

  // Extract commonly used state values for backward compatibility
  const showAutocompleteUI = uiState.autocomplete.show;
  const activeCellKey = uiState.autocomplete.activeCellKey;
  const cursorPos = uiState.autocomplete.cursorPos;
  const editingCellKey = uiState.editing.cellKey;
  const selectedIssue = uiState.selectedIssue;
  const editingDeadlineId = uiState.editing.deadlineId;
  const editingResponsibleCellKey = uiState.editing.responsibleCellKey;
  const responsibleSearchInput = uiState.responsibleSearch.input;
  const responsibleSearchResults = uiState.responsibleSearch.results;
  const hoveredCellKey = uiState.hover.cellKey;
  const selectedResponsibleIndex = uiState.responsibleSearch.selectedIndex;
  const statusMenuCellKey = uiState.statusMenuCellKey;
  const questionActionsMenuIssueId = uiState.questionActionsMenuIssueId;
  const showAddIssueRowUI = uiState.showAddIssueRow;
  const hoverTableHeader = uiState.hover.tableHeader;
  const hoverButton = uiState.hover.button;
  const focusIssueId = uiState.focusIssueId;
  const dragListeners = uiState.dragListeners;

  // Backward compatibility setters (map old setter calls to new methods)
  const setShowAutocomplete = (show: boolean, cellKey?: string, pos?: number) => {
    if (show && cellKey !== undefined && pos !== undefined) {
      showAutocomplete(cellKey, pos);
    } else {
      hideAutocomplete();
    }
  };
  const setActiveCellKeyCompat = setActiveCellKey;
  const setCursorPosCompat = setCursorPos;
  const setEditingCellKeyCompat = startEditCell;
  const setEditingDeadlineIdCompat = startEditDeadline;
  const setEditingResponsibleCellKeyCompat = startEditResponsible;
  const setResponsibleSearchInputCompat = setResponsibleSearchInput;
  const setResponsibleSearchResultsCompat = setResponsibleSearchResults;
  const setSelectedResponsibleIndexCompat = setSelectedResponsibleIndex;
  const setHoveredCellKeyCompat = setHoveredCellKey;
  const setHoverTableHeaderCompat = setHoverTableHeader;
  const setHoverButtonCompat = setHoverButton;
  const setStatusMenuCellKeyCompat = (cellKey: string | null) => {
    if (cellKey) showStatusMenu(cellKey);
    else hideStatusMenu();
  };
  const setQuestionActionsMenuIssueIdCompat = (issueId: string | null) => {
    if (issueId) showQuestionActionsMenu(issueId);
    else hideQuestionActionsMenu();
  };
  const setShowAddIssueRowCompat = (show: boolean) => {
    if (show) showAddIssueRow();
    else hideAddIssueRow();
  };
  const setSelectedIssueCompat = selectIssue;

  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const originalQuestionRefs = useRef<Record<string, string>>({});
  const lastBlurTimestamp = useRef<Record<string, number>>({});

  // State for issue responsible search
  const [editingIssueResponsibleId, setEditingIssueResponsibleId] = useState<string | null>(null);
  const [issueResponsibleSearchInput, setIssueResponsibleSearchInput] = useState('');
  const [issueResponsibleSearchResults, setIssueResponsibleSearchResults] = useState<any[]>([]);
  const [selectedIssueResponsibleIndex, setSelectedIssueResponsibleIndex] = useState(0);

  // Состояние для отслеживания свернутых родительских задач
  const [collapsedParents, setCollapsedParents] = useState<Set<string>>(new Set());

  // State for comment deadline editing
  const [editingCommentDeadlineCellKey, setEditingCommentDeadlineCellKey] = useState<string | null>(null);

  // State for permanent new issue row
  const [permanentRowQuestion, setPermanentRowQuestion] = useState('');

  // Archive state for appendCommentForToday functionality
  const [archivingIssueId, setArchivingIssueId] = useState<string | null>(null);
  const [archivedComments, setArchivedComments] = useState<Record<string, {
    todayComment: DailyUpdate;
    previousComment: DailyUpdate | null;
  }>>({});

  // Escalation state
  const [escalateModalOpen, setEscalateModalOpen] = useState(false);
  const [escalatingIssueId, setEscalatingIssueId] = useState<string | null>(null);
  const [projectInfo, setProjectInfo] = useState<{ id: string; name: string } | null>(null);

  // Share state
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [sharingIssueId, setSharingIssueId] = useState<string | null>(null);

  // Delegation state
  const [delegateModalOpen, setDelegateModalOpen] = useState(false);
  const [delegatingIssueId, setDelegatingIssueId] = useState<string | null>(null);
  const [childProjects, setChildProjects] = useState<Array<{ id: string; name: string; code: string }>>([]);

  // Filter state
  const [filterAssignedToMe, setFilterAssignedToMe] = useState(false);
  const [filterInSprint, setFilterInSprint] = useState(false);
  const [filterCreatedDateFrom, setFilterCreatedDateFrom] = useState<string | null>(null);
  const [filterCreatedDateTo, setFilterCreatedDateTo] = useState<string | null>(null);
  const [filterDueDateFrom, setFilterDueDateFrom] = useState<string | null>(null);
  const [filterDueDateTo, setFilterDueDateTo] = useState<string | null>(null);

  // Настройка sensors для drag and drop (отключено в readOnly режиме)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: readOnly ? 999999 : 8, // Отключаем DnD в readOnly
      },
    })
  );

  // Drag and drop handlers
  const { handleDragEnd } = useDragAndDropHandlers(issues, setIssues, projectId, message);

  // Column management
  const {
    handleToggleColumnVisibility,
    getColumnWidth,
    getLastCommentStatus,
    getLastComment,
  } = useColumnManagement(projectId, hiddenColumns, setHiddenColumns, todayStr);

  // Create callback to clear focus issue ID
  const clearFocusIssueId = () => setFocusIssueId(null);

  // Menu keyboard and click-outside control
  useMenuKeyboardControl(statusMenuCellKey, hideStatusMenu);

  // Focus on new issue
  useFocusOnNewIssue(focusIssueId, clearFocusIssueId, textareaRefs);

  // Генерируем заголовки столбцов на основе projectColumns и данных
  const generateColumnHeaders = (): ColumnHeader[] => {
    // For sprint releases (readOnly mode), show snapshot column instead of last/today
    if (readOnly) {
      return [
        { date: null, label: t('issueTable.question') },
        { date: 'snapshot', label: t('table.snapshotStatus') },
      ];
    }

    const headers: ColumnHeader[] = [
      { date: null, label: t('issueTable.question') },
      { date: 'last', label: t('columnVisibility.previous') },
      { date: 'today', label: t('table.todayUpdate') },
    ];

    return headers;
  };

  const columnHeaders = generateColumnHeaders();

  const getCellValue = (issue: Issue, columnDate: string | null): string | React.ReactNode => {
    if (columnDate === null) {
      // Добавляем визуальный индикатор для подзадач
      if (issue.parent_id) {
        return (
          <span style={{ paddingLeft: '20px', position: 'relative' }}>
            <span style={{ position: 'absolute', left: 0, color: '#999', fontSize: '12px' }}>
              └─
            </span>
            {issue.question}
          </span>
        );
      }
      return issue.question;
    }

    return getCellTextUtil(issue, columnDate, todayStr, textareaRefs.current);
  };

  const handleCellChange = (issueId: string, columnDate: string | null, value: string, updateId?: string) => {
    // Получаем сегодняшнюю дату в формате ДД.ММ.ГГГГ
    const today = new Date();
    const todayStr = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;

    // Если это сегодня и дата представлена реальной датой, используем 'today' для хранения
    const dateToUse = (columnDate === 'today' || columnDate === todayStr) ? 'today' : columnDate;

    // Если это постоянная строка, обновляем её отдельное состояние
    if (issueId === 'permanent-new-issue-row' && columnDate === null) {
      setPermanentRowQuestion(value);
      return;
    }

    setIssues((prevIssues) => {
      const updatedIssues = prevIssues.map((issue) => {
        if (issue.id !== issueId) return issue;

        if (columnDate === null) {
          // Store the original value on first change for this cell
          const cellKey = `${issueId}-null`;
          if (!originalQuestionRefs.current[cellKey]) {
            originalQuestionRefs.current[cellKey] = issue.question;
          }
          return { ...issue, question: value };
        }

        // Если передан updateId, используем его для точного поиска
        if (updateId) {
          const existingUpdateIndex = issue.updates.findIndex((u) => u.id === updateId);
          if (existingUpdateIndex !== -1) {
            return {
              ...issue,
              updates: issue.updates.map((update, idx) =>
                idx === existingUpdateIndex ? { ...update, comment: value } : update
              ),
            };
          }
          // Если обновление с таким ID не найдено, создаем новое
        }

        // Проверяем, существует ли уже обновление на эту дату (ищем и по 'today' и по реальной дате)
        // Это для совместимости, если updateId не передан
        const existingUpdateIndex = issue.updates.findIndex((u) => u.date === dateToUse || u.date === columnDate);

        if (existingUpdateIndex !== -1) {
          // Обновляем существующее обновление
          return {
            ...issue,
            updates: issue.updates.map((update, idx) =>
              idx === existingUpdateIndex ? { ...update, comment: value } : update
            ),
          };
        } else {
          // Создаем новое обновление с использованием 'today' для сегодняшней даты
          // Генерируем временный ID для новых обновлений (будет заменен на реальный после сохранения на бэк)
          const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          return {
            ...issue,
            updates: [
              ...issue.updates,
              {
                id: tempId,
                date: dateToUse ?? '',
                comment: value,
                statusType: 'BACKLOG' as StatusType,
              } as DailyUpdate,
            ],
          };
        }
      });

      // НЕ добавляем новую строку автоматически при редактировании
      // Новая строка добавится только после успешного сохранения

      return updatedIssues;
    });
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>, issueId: string, columnDate: string | null) => {
    const pastedText = e.clipboardData.getData('text');

    // Проверяем, содержит ли текст табуляцию или переносы (признак многоячейки из Excel)
    if (pastedText.includes('\t') || pastedText.split('\n').length > 1) {
      e.preventDefault();

      // Разделяем на строки и столбцы
      const rows = pastedText.split('\n').map(row => row.split('\t')).filter(row => row.some(cell => cell.trim()));

      // Находим текущую позицию issue и column в таблице
      const currentIssueIndex = issues.findIndex(i => i.id === issueId);
      const currentColumnIndex = columnHeaders.findIndex(h => h.date === columnDate);

      if (currentIssueIndex === -1 || currentColumnIndex === -1) return;

      setIssues((prevIssues) => {
        const updatedIssues = [...prevIssues];

        // Создаем необходимое количество новых строк если недостаточно
        const requiredRows = currentIssueIndex + rows.length;
        const newRowsNeeded = Math.max(0, requiredRows - updatedIssues.length + 1); // +1 чтобы был буфер

        for (let i = 0; i < newRowsNeeded; i++) {
          updatedIssues.push({
            id: Math.random().toString(36).substr(2, 9),
            question: '',
            updates: [],
            isTemporary: true,
          });
        }

        // Применяем данные из пасты в таблицу
        rows.forEach((row, rowOffset) => {
          const targetIssueIndex = currentIssueIndex + rowOffset;
          if (targetIssueIndex >= updatedIssues.length) return;

          const targetIssue = updatedIssues[targetIssueIndex];

          row.forEach((cellValue, colOffset) => {
            const targetColumnIndex = currentColumnIndex + colOffset;
            if (targetColumnIndex >= columnHeaders.length || !cellValue.trim()) return;

            const targetColumn = columnHeaders[targetColumnIndex];

            // Обновляем значение ячейки напрямую (без handleCellChange чтобы не было множественных вызовов setIssues)
            if (targetColumn.date === null) {
              targetIssue.question = cellValue.trim();
            } else {
              const dateToUse = (targetColumn.date === 'today') ? 'today' : targetColumn.date;
              const existingUpdateIndex = targetIssue.updates.findIndex((u) => u.date === dateToUse || u.date === targetColumn.date);

              if (existingUpdateIndex !== -1) {
                targetIssue.updates[existingUpdateIndex].comment = cellValue.trim();
              } else {
                targetIssue.updates.push({
                  date: dateToUse,
                  comment: cellValue.trim(),
                  statusType: 'BACKLOG' as StatusType,
                  originalComment: undefined,
                });
              }
            }
          });
        });

        // НЕ добавляем новую строку после paste
        // Новая строка добавится только после успешного сохранения вопроса через handleCellBlur
        return updatedIssues;
      });
    }
  };

  /**
   * Добавить новый комментарий для сегодня
   * Старый 'today' комментарий остается как есть (не удаляется)
   * Добавляется новый пустой 'today' комментарий в конец массива
   *
   * Результат:
   * - Колонка "Последний комментарий" будет показывать новый (последний элемент)
   * - Колонка "Предыдущие комментарии" будет показывать старый (второй с конца)
   */
  const handleAppendCommentForToday = (issueId: string) => {
    const issue = issues.find((i) => i.id === issueId);
    if (!issue) return;

    // Получаем последний 'today' комментарий для проверки
    const todayUpdates = issue.updates.filter((u) => u.date === 'today' || u.date.startsWith(todayStr));
    const lastTodayComment = todayUpdates[todayUpdates.length - 1];
    if (!lastTodayComment || !lastTodayComment.comment.trim()) {
      return; // Не добавляем если последний комментарий пустой
    }

    // Сохраняем текущее состояние для отката
    const previousComment = getPreviousComment(issue, todayStr);
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    // Удаляем старую ссылку на textarea для 'today' перед созданием нового комментария
    const cellKey = `${issueId}-today`;
    if (textareaRefs.current[cellKey]) {
      delete textareaRefs.current[cellKey];
    }

    setArchivedComments((prev) => ({
      ...prev,
      [issueId]: {
        todayComment: lastTodayComment,
        previousComment,
        newEmptyUpdateId: tempId, // ID нового пустого комментария для отката
      },
    }));

    // Добавить новый пустой 'today' комментарий в конец массива
    setIssues((prevIssues) =>
      prevIssues.map((i) => {
        if (i.id !== issueId) return i;

        return {
          ...i,
          updates: [
            ...i.updates,
            {
              id: tempId,
              date: 'today',
              comment: '',
              statusType: 'BACKLOG' as StatusType,
              originalComment: undefined,
            },
          ],
        };
      })
    );

    // Отметить режим архивирования
    setArchivingIssueId(issueId);

    // Установить фокус на новый пустой комментарий
    setTimeout(() => {
      const cellKey = `${issueId}-today`;
      setEditingCellKeyCompat(cellKey);

      // Дождаться отрисовки textarea перед фокусировкой
      setTimeout(() => {
        const textarea = textareaRefs.current[cellKey];
        if (textarea) {
          // Очищаем значение textarea для нового пустого комментария
          textarea.value = '';
          textarea.focus();
          textarea.selectionStart = 0;
          textarea.selectionEnd = 0;
        }
      }, 0);
    }, 0);
  };

  const handleResponsibleSearch = async (query: string, issueId: string, cellDate: string | null) => {
    setResponsibleSearchInputCompat(query);
    if (query.trim()) {
      try {
        // Получаем issue
        const issue = issues.find((i) => i.id === issueId);
        if (!issue) {
          setResponsibleSearchResultsCompat([]);
          return;
        }

        // Получаем project_id из первой связи с проектом
        const projectId = issue.projectLinks?.[0]?.project_id;
        if (!projectId) {
          console.warn('Issue is not linked to any project');
          setResponsibleSearchResultsCompat([]);
          return;
        }

        // Получаем участников проекта
        const membersResponse = await projectMemberAPI.getMembers(projectId);
        const projectMembers = membersResponse.data || [];

        // Извлекаем пользователей из projectMembers
        const projectUsers = projectMembers
          .filter((member: any) => member.user) // Только те, у кого есть user
          .map((member: any) => member.user);

        // Фильтруем по поисковому запросу
        const queryLower = query.toLowerCase();
        const searchResults = projectUsers.filter((user: any) => {
          const nameMatch = user.name?.toLowerCase().includes(queryLower);
          const accountMatch = user.account?.toLowerCase().includes(queryLower);
          const emailMatch = user.email?.toLowerCase().includes(queryLower);
          return nameMatch || accountMatch || emailMatch;
        });

        // Получаем update для текущей ячейки
        let update = null;
        if (cellDate === 'last') {
          update = getPreviousComment(issue, todayStr);
        } else {
          update = issue.updates.find((u) => u.date === cellDate || u.date === todayStr);
        }

        const currentResponsibles = update?.responsibles || [];
        const currentResponsibleIds = new Set(currentResponsibles.map((r) => r.id));

        // Фильтруем пользователей - исключаем уже добавленных
        const filteredResults = searchResults.filter(
          (user: any) => !currentResponsibleIds.has(user.id)
        );

        setResponsibleSearchResultsCompat(filteredResults);
      } catch (error) {
        console.error('Failed to search project members:', error);
        setResponsibleSearchResultsCompat([]);
      }
    } else {
      setResponsibleSearchResultsCompat([]);
    }
  };

  const handleIssueResponsibleSearch = async (query: string, issueId: string) => {
    setIssueResponsibleSearchInput(query);
    if (query.trim()) {
      try {
        // Получаем issue
        const issue = issues.find((i) => i.id === issueId);
        if (!issue) {
          setIssueResponsibleSearchResults([]);
          return;
        }

        // Получаем project_id из первой связи с проектом
        const projectId = issue.projectLinks?.[0]?.project_id;
        if (!projectId) {
          console.warn('Issue is not linked to any project');
          setIssueResponsibleSearchResults([]);
          return;
        }

        // Получаем участников проекта
        const membersResponse = await projectMemberAPI.getMembers(projectId);
        const projectMembers = membersResponse.data || [];

        // Извлекаем пользователей из projectMembers
        const projectUsers = projectMembers
          .filter((member: any) => member.user) // Только те, у кого есть user
          .map((member: any) => member.user);

        // Фильтруем по поисковому запросу
        const queryLower = query.toLowerCase();
        const searchResults = projectUsers.filter((user: any) => {
          const nameMatch = user.name?.toLowerCase().includes(queryLower);
          const accountMatch = user.account?.toLowerCase().includes(queryLower);
          const emailMatch = user.email?.toLowerCase().includes(queryLower);
          return nameMatch || accountMatch || emailMatch;
        });

        // Исключаем уже добавленных ответственных
        const currentResponsibles = issue.responsibles || [];
        const currentResponsibleIds = new Set(currentResponsibles.map((r) => r.id));

        const filteredResults = searchResults.filter(
          (user: any) => !currentResponsibleIds.has(user.id)
        );

        setIssueResponsibleSearchResults(filteredResults);
      } catch (error) {
        console.error('Failed to search project members:', error);
        setIssueResponsibleSearchResults([]);
      }
    } else {
      setIssueResponsibleSearchResults([]);
    }
  };

  // Handler для удаления/отвязки issue
  const handleRemoveIssue = (issueId: string) => {
    // Определяем тип связи текущего проекта с задачей
    const issue = issues.find((i) => i.id === issueId);
    if (!issue) return;

    const currentLink = issue.projectLinks?.find(link => link.project_id === projectId);
    const isOriginIssue = currentLink?.link_type === 'ORIGIN';

    if (isOriginIssue) {
      // Для ORIGIN задач - показываем модалку удаления (soft delete)
      Modal.confirm({
        title: t('table.deleteIssueTitle'),
        content: t('table.deleteIssueContent'),
        okText: t('common.delete'),
        cancelText: t('common.cancel'),
        okButtonProps: { danger: true },
        onOk: async () => {
          try {
            // Вызываем API для логического удаления issue
            await issueAPI.delete(issueId);
            message.success(t('table.issueDeleted'));

            // Удаляем из локального state
            setIssues((prevIssues) => prevIssues.filter((issue) => issue.id !== issueId));
          } catch (error: any) {
            message.error(error.response?.data?.error || t('table.deleteFailed'));
          }
        },
      });
    } else {
      // Для не-ORIGIN задач - показываем модалку отвязки
      Modal.confirm({
        title: t('table.unlinkIssueTitle'),
        content: t('table.unlinkIssueContent'),
        okText: t('table.unlink'),
        cancelText: t('common.cancel'),
        okButtonProps: { danger: true },
        onOk: async () => {
          try {
            // Вызываем API для удаления связи issue-project
            await issueAPI.removeProjectLink(issueId, projectId);
            message.success(t('table.issueUnlinked'));

            // Удаляем из локального state
            setIssues((prevIssues) => prevIssues.filter((issue) => issue.id !== issueId));
          } catch (error: any) {
            message.error(error.response?.data?.error || t('table.unlinkFailed'));
          }
        },
      });
    }
  };

  // Handler для обновления issue (например, is_in_sprint)
  const handleIssueUpdate = (issueId: string, updates: Partial<Issue>) => {
    setIssues((prevIssues) =>
      prevIssues.map((issue) =>
        issue.id === issueId ? { ...issue, ...updates } : issue
      )
    );
  };

  const handleEscalate = async (
    issueId: string,
    parentProjectData?: { name: string; code?: string; description?: string }
  ) => {
    // Check if parent project exists
    // projectPath contains: [root, ..., parent, current]
    // So parent is at index length-2, and we need at least 2 items
    if (!parentProjectData && projectParentId && projectPath && projectPath.length >= 2) {
      // Parent exists, show confirmation modal
      const parentProject = projectPath[projectPath.length - 2]; // Parent is second-to-last

      Modal.confirm({
        title: t('table.escalateConfirmTitle'),
        content: `Задача будет эскалирована в родительский проект "${parentProject.name}"`,
        okText: t('actions.escalate'),
        cancelText: t('common.cancel'),
        onOk: async () => {
          try {
            await issueAPI.escalate(issueId);
            message.success(t('table.escalateSuccess'));
            setEscalatingIssueId(null);
            // Reload issues to show the updated state
            // Note: Parent component should handle this via refetch
          } catch (error: any) {
            // Check for ALREADY_ESCALATED error code
            if (error.response?.data?.code === 'ALREADY_ESCALATED') {
              message.warning(t('table.alreadyEscalated'));
              return;
            }
            message.error(error.response?.data?.error || error.message || t('table.escalateFailed'));
          }
        }
      });
      return;
    }

    // No parent or creating new parent
    try {
      await issueAPI.escalate(issueId, parentProjectData);
      message.success(t('table.escalateSuccess'));
      // Close modal
      setEscalateModalOpen(false);
      setEscalatingIssueId(null);
      setProjectInfo(null);
      // Reload issues to show the updated state
      // Note: Parent component should handle this via refetch
    } catch (error: any) {
      // Check for NO_PARENT_PROJECT error code
      if (error.response?.data?.code === 'NO_PARENT_PROJECT') {
        const currentProject = error.response.data.currentProject;
        setProjectInfo({
          id: currentProject.id,
          name: currentProject.name,
        });
        setEscalatingIssueId(issueId);
        setEscalateModalOpen(true);
        return; // Don't throw, show modal instead
      }
      // Check for ALREADY_ESCALATED error code
      if (error.response?.data?.code === 'ALREADY_ESCALATED') {
        message.warning(t('table.alreadyEscalated'));
        return;
      }
      message.error(error.response?.data?.error || error.message || t('table.escalateFailed'));
      throw error;
    }
  };

  const handleDelegate = async (
    issueId: string,
    childProjectId?: string,
    childProjectData?: { name: string; code?: string; description?: string }
  ) => {
    try {
      await issueAPI.delegate(issueId, childProjectId, childProjectData);
      message.success(t('table.delegateSuccess'));
      // Close modal
      setDelegateModalOpen(false);
      setDelegatingIssueId(null);
      setProjectInfo(null);
      setChildProjects([]);
    } catch (error: any) {
      // Check for NO_CHILD_PROJECTS error code
      if (error.response?.data?.code === 'NO_CHILD_PROJECTS') {
        const { currentProject, children } = error.response.data;
        setProjectInfo({
          id: currentProject.id,
          name: currentProject.name,
        });
        setChildProjects(children || []);
        setDelegatingIssueId(issueId);
        setDelegateModalOpen(true);
        return; // Don't throw, show modal instead
      }
      // Check for ALREADY_DELEGATED error code
      if (error.response?.data?.code === 'ALREADY_DELEGATED') {
        message.warning(t('table.alreadyDelegated'));
        return;
      }
      message.error(error.response?.data?.error || error.message || t('table.delegateFailed'));
      throw error;
    }
  };

  const handleShare = async (
    targetProjectId?: string,
    targetProjectCode?: string
  ) => {
    if (!sharingIssueId) {
      message.error('No issue selected for sharing');
      return;
    }

    try {
      await issueAPI.share(sharingIssueId, targetProjectId, targetProjectCode);
      message.success(t('table.shareSuccess'));
      // Close modal
      setShareModalOpen(false);
      setSharingIssueId(null);
      // Reload issues to show the updated state
      // Note: Parent component should handle this via refetch
    } catch (error: any) {
      // Error handling is done in ShareModal component
      throw error;
    }
  };

  const handleMarkAsBug = async (issueId: string) => {
    try {
      const response = await issueAPI.markAsBug(issueId);
      const updatedIssue = response.data.issue;

      // Update local state with new issue_type
      setIssues((prevIssues) =>
        prevIssues.map((issue) =>
          issue.id === issueId
            ? { ...issue, issue_type: updatedIssue.issue_type }
            : issue
        )
      );

      message.success(
        updatedIssue.issue_type === 'BUG'
          ? t('table.markedBug')
          : t('table.markedRegular')
      );
    } catch (error: any) {
      message.error(error.response?.data?.error || t('table.typeChangeFailed'));
      throw error;
    }
  };

  const handleMarkAsRoutine = async (issueId: string) => {
    try {
      const response = await issueAPI.markAsRoutine(issueId);
      const updatedIssue = response.data.issue;

      // Update local state with new issue_type
      setIssues((prevIssues) =>
        prevIssues.map((issue) =>
          issue.id === issueId
            ? { ...issue, issue_type: updatedIssue.issue_type }
            : issue
        )
      );

      message.success(
        updatedIssue.issue_type === 'ROUTINE'
          ? t('table.markedRoutine')
          : t('table.markedRegular')
      );
    } catch (error: any) {
      message.error(error.response?.data?.error || t('table.typeChangeFailed'));
      throw error;
    }
  };

  const handleCellBlurByKey = async (cellKey: string) => {
    // Извлекаем issueId и columnDate из cellKey
    // cellKey format: `${issue.id}-${header.date}`
    // Возможные даты: 'null', 'today', 'DD.MM.YYYY'
    // Проще всего - найти последний '-' и проверить, является ли то, что после него, датой

    let columnDate: string | null = null;
    let issueId = cellKey;

    // Пытаемся найти последний разделитель
    // Даты могут содержать точки (DD.MM.YYYY) или быть строками 'null', 'today', 'last'
    const lastDashIndex = cellKey.lastIndexOf('-');

    if (lastDashIndex !== -1) {
      const potentialDate = cellKey.substring(lastDashIndex + 1);
      // Проверяем, является ли это валидной датой или специальным значением
      if (potentialDate === 'null' || potentialDate === 'today' || potentialDate === 'last' || /^\d{2}\.\d{2}\.\d{4}$/.test(potentialDate)) {
        columnDate = potentialDate === 'null' ? null : potentialDate;
        issueId = cellKey.substring(0, lastDashIndex);
      }
    }

    await handleCellBlur(issueId, columnDate);
  };

  const handleCellBlur = async (issueId: string, columnDate: string | null) => {
    // Получаем текущее значение из textarea (это самый актуальный источник)
    const cellKey = `${issueId}-${columnDate}`;
    const textareaValue = textareaRefs.current[cellKey]?.value || '';

    // Предотвращаем двойной вызов для одной и той же ячейки
    const now = Date.now();
    const lastBlur = lastBlurTimestamp.current[cellKey];
    if (lastBlur && now - lastBlur < 100) {
      // Если прошло меньше 100ms с последнего blur для этой ячейки - пропускаем
      return;
    }
    lastBlurTimestamp.current[cellKey] = now;

    // Для постоянной строки создаём временный issue объект
    const isPermanentRow = issueId === 'permanent-new-issue-row';
    let issue: Issue | undefined;

    if (isPermanentRow) {
      issue = {
        id: 'permanent-new-issue-row',
        question: permanentRowQuestion,
        updates: [],
        isTemporary: true,
      } as Issue;
    } else {
      issue = issues.find((i) => i.id === issueId);
      if (!issue) return;
    }

    // Проверяем, это сегодня или нет
    const isToday = columnDate === 'today' || columnDate === todayStr;

    let updateToSave: DailyUpdate | null = null;
    let updateDateInStore: string | null = null; // Дата, по которой искать обновление в store

    if (isToday) {
      // Обработка отката архивирования (appendCommentForToday)
      if (archivingIssueId === issueId) {
        const isCommentEmpty = !textareaValue.trim();

        if (isCommentEmpty) {
          // Откатываем архивирование - удаляем новое пустое обновление
          const archived = archivedComments[issueId];
          if (archived) {
            const newEmptyUpdateId = (archived as any).newEmptyUpdateId;
            setIssues((prevIssues) => {
              return prevIssues.map((i) => {
                if (i.id !== issueId) return i;

                // Удаляем новое пустое обновление (которое было добавлено при архивировании)
                // Используем ID для точной идентификации
                return {
                  ...i,
                  updates: i.updates.filter((u) => u.id !== newEmptyUpdateId),
                };
              });
            });

            // Очищаем состояние архивирования
            setArchivedComments((prev) => {
              const updated = { ...prev };
              delete updated[issueId];
              return updated;
            });
            setArchivingIssueId(null);

            // Сбрасываем режим редактирования и удаляем ссылку на textarea
            setEditingCellKeyCompat(null);
            const cellKey = `${issueId}-today`;
            if (textareaRefs.current[cellKey]) {
              delete textareaRefs.current[cellKey];
            }
          }
          return;
        } else {
          // Пользователь ввел новый комментарий - сохраняем архивирование как успешное
          setArchivedComments((prev) => {
            const updated = { ...prev };
            delete updated[issueId];
            return updated;
          });
          setArchivingIssueId(null);
        }
      }

      // Используем getUpdateForColumn для поиска комментария "сегодня"
      updateToSave = getUpdateForColumn(issue, 'today', todayStr) ?? null;

      // Если обновления нет, выходим
      if (!updateToSave) return;

      const isCommentEmpty = !textareaValue.trim();
      const hadOriginalContent = updateToSave.originalComment !== undefined;

      // Если комментарий пуст и это было новое обновление (не было originalComment) - удаляем и выходим
      if (isCommentEmpty && !hadOriginalContent) {
        setIssues((prevIssues) =>
          prevIssues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.filter((u) => u !== updateToSave),
            };
          })
        );
        return;
      }

      // Если комментарий пуст и был originalComment - восстанавливаем исходный текст
      if (isCommentEmpty && hadOriginalContent) {
        const restoredComment = updateToSave.originalComment || updateToSave.comment;

        setIssues((prevIssues) =>
          prevIssues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.map((u) => {
                if (u !== updateToSave) return u;
                // Восстанавливаем исходный комментарий
                return {
                  ...u,
                  comment: restoredComment,
                };
              }),
            };
          })
        );

        // Обновляем значение textarea на восстановленный текст
        const textarea = textareaRefs.current[cellKey];
        if (textarea) {
          textarea.value = restoredComment;
        }

        return;
      }

      // Если контент не изменился - выходим
      if (hadOriginalContent && textareaValue.trim() === (updateToSave.originalComment ?? '').trim()) {
        return; // Контент не изменился, не отправляем на бэкенд
      }

      // Сохраняем реальную дату в переменную для последующего обновления store
      updateDateInStore = updateToSave.date; // Запоминаем текущую дату в store
    } else if (columnDate === 'last') {
      // Обработка колонки "Последний комментарий"
      // Когда пользователь редактирует последний комментарий, мы должны обновить его
      // но при сохранении использовать его оригинальную дату

      const lastComment = getPreviousComment(issue, todayStr);
      if (!lastComment) return; // Если нет последнего комментария, ничего не делаем

      // Check if text was emptied
      const isCommentEmpty = !textareaValue.trim();
      const hadOriginalContent = lastComment.originalComment !== undefined;

      // If emptied and had original content, restore it
      if (isCommentEmpty && hadOriginalContent) {
        const restoredComment = lastComment.originalComment || lastComment.comment;

        setIssues((prevIssues) =>
          prevIssues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.map((u) => {
                if (u !== lastComment) return u;
                return {
                  ...u,
                  comment: restoredComment,
                };
              }),
            };
          })
        );

        // Обновляем значение textarea на восстановленный текст
        const textarea = textareaRefs.current[cellKey];
        if (textarea) {
          textarea.value = restoredComment;
        }

        return;
      }

      // Проверяем, изменился ли текст (сравниваем с originalComment)
      const hasChanged = textareaValue.trim() !== (lastComment.originalComment || lastComment.comment).trim();
      if (!hasChanged) return; // Не изменилось - ничего не делаем

      // Используем прямую ссылку на найденный последний комментарий (более надежно)
      updateToSave = lastComment;

      // Используем оригинальную дату последнего комментария для сохранения
      columnDate = lastComment.date;

    } else if (columnDate === null) {
      // Сохраняем новый issue если это новый вопрос
      const isNewIssue = issue.isTemporary === true;

      if (textareaValue.trim() && isNewIssue && projectId) {
        // Это новый issue - сохраняем в базу
        try {

          // Находим следующий сохраненный issue для insert_before_id (пропускаем временные)
          const currentIndex = issues.findIndex(i => i.id === issueId);
          let nextIssue = null;
          for (let i = currentIndex + 1; i < issues.length; i++) {
            if (!issues[i].isTemporary) {
              nextIssue = issues[i];
              break;
            }
          }
          const insertBeforeId = nextIssue?.id;

          const response = await issueAPI.create({
            project_id: projectId,
            name: textareaValue.trim(),
            insert_before_id: insertBeforeId, // Вставляем перед следующим вопросом в списке
            parent_id: issue.parent_id || undefined, // Передаем parent_id если это подвопрос
          });

          // Сохраняем оригинальное значение вопроса для новосозданного issue с его новым ID
          const newIssueId = response.data.issue.id;
          const newIssueNumber = response.data.issue.number; // Получаем номер вопроса из ответа
          // Удаляем старый ref с временным ID
          delete originalQuestionRefs.current[`${issueId}-null`];
          delete textareaRefs.current[`${issueId}-null`];
          // Сохраняем новый ref с реальным ID
          originalQuestionRefs.current[`${newIssueId}-null`] = textareaValue.trim();

          // Обновляем ID в локальном состоянии, убираем isTemporary и добавляем isNew, и сохраняем номер
          if (isPermanentRow) {
            // Для постоянной строки добавляем новый вопрос в конец перед постоянной строкой
            setIssues((prevIssues) => [
              ...prevIssues,
              {
                id: newIssueId,
                number: newIssueNumber,
                question: textareaValue.trim(),
                updates: [],
                isTemporary: false,
                isNew: true,
              } as Issue,
            ]);

            // Очищаем состояние постоянной строки
            setPermanentRowQuestion('');
          } else {
            // Для обычной временной строки просто обновляем её
            setIssues((prevIssues) =>
              prevIssues.map((i) => {
                if (i.id === issueId) {
                  return { ...i, id: newIssueId, number: newIssueNumber, isTemporary: false, isNew: true };
                }
                return i;
              })
            );
          }

          // Скрываем строку добавления после успешного создания (только для не-постоянной строки)
          if (!isPermanentRow) {
            setShowAddIssueRowCompat(false);
          }

          // Устанавливаем фокус на textarea "Сегодня" для только что созданного issue
          setTimeout(() => {
            const cellKey = `${newIssueId}-today`;
            setEditingCellKeyCompat(cellKey);
            const textarea = textareaRefs.current[cellKey];
            if (textarea) {
              textarea.focus();
            }
          }, 100);

          message.success({
            content: '✓ Вопрос добавлен',
            duration: 2,
            style: { marginTop: '20px' },
          });
        } catch (error) {
          console.error('Failed to create issue:', error);
          message.error({
            content: '✗ Ошибка при добавлении вопроса',
            duration: 2,
            style: { marginTop: '20px' },
          });
        }
      } else if (!textareaValue.trim() && isNewIssue) {
        // Если это постоянная строка для добавления - не удаляем её
        if (isPermanentRow) {
          // Очищаем состояние и refs
          setPermanentRowQuestion('');
          delete originalQuestionRefs.current[`${issueId}-null`];
          delete textareaRefs.current[`${issueId}-null`];
          return; // Не удаляем строку
        }

        // Если текст пустой и это временный issue - удаляем его
        setIssues((prevIssues) => prevIssues.filter((i) => i.id !== issueId));

        // Очищаем refs
        delete originalQuestionRefs.current[`${issueId}-null`];
        delete textareaRefs.current[`${issueId}-null`];

        // Скрываем строку добавления если это была та строка
        setShowAddIssueRowCompat(false);
      } else if (!isNewIssue) {
        // Это существующий issue (но не новый созданный)
        const cellKey = `${issueId}-null`;
        const originalQuestion = originalQuestionRefs.current[cellKey] || issue.question;

        if (!textareaValue.trim()) {
          // Текст удален - восстанавливаем оригинал
          setIssues((prevIssues) =>
            prevIssues.map((i) => {
              if (i.id !== issueId) return i;
              return {
                ...i,
                question: originalQuestion,
              };
            })
          );

          // Обновляем значение textarea на восстановленный текст
          const textarea = textareaRefs.current[cellKey];
          if (textarea) {
            textarea.value = originalQuestion;
          }

          // Clear the stored original value
          delete originalQuestionRefs.current[cellKey];
          return;
        }

        const hasChanged = textareaValue.trim() !== originalQuestion;

        if (hasChanged) {
          // Вопрос был отредактирован - обновляем его
          try {
            const response = await issueAPI.update(issueId, {
              name: textareaValue.trim(),
            });

            // Clear the stored original value after successful update
            delete originalQuestionRefs.current[cellKey];

            message.success({
              content: '✓ Вопрос обновлен',
              duration: 2,
              style: { marginTop: '20px' },
            });
          } catch (error) {
            message.error({
              content: '✗ Ошибка при обновлении вопроса',
              duration: 2,
              style: { marginTop: '20px' },
            });
          }
        } else {
          // Clear the stored original value if no change was made
          delete originalQuestionRefs.current[cellKey];
        }
      } else if (issue.isNew) {
        // Это новосозданный issue
        const cellKey = `${issueId}-null`;
        const originalQuestion = originalQuestionRefs.current[cellKey] || issue.question;

        if (!textareaValue.trim()) {
          // Текст удален - восстанавливаем оригинал
          setIssues((prevIssues) =>
            prevIssues.map((i) => {
              if (i.id !== issueId) return i;
              return {
                ...i,
                question: originalQuestion,
              };
            })
          );

          // Обновляем значение textarea на восстановленный текст
          const textarea = textareaRefs.current[cellKey];
          if (textarea) {
            textarea.value = originalQuestion;
          }

          // Clear the stored original value
          delete originalQuestionRefs.current[cellKey];
          return;
        }

        const hasChanged = textareaValue.trim() !== originalQuestion;

        if (hasChanged) {
          // Вопрос был отредактирован - обновляем его
          try {
            const response = await issueAPI.update(issueId, {
              name: textareaValue.trim(),
            });

            // Clear the stored original value after successful update
            delete originalQuestionRefs.current[cellKey];

            message.success({
              content: '✓ Вопрос обновлен',
              duration: 2,
              style: { marginTop: '20px' },
            });
          } catch (error) {
            message.error({
              content: '✗ Ошибка при обновлении вопроса',
              duration: 2,
              style: { marginTop: '20px' },
            });
          }
        } else {
          // Clear the stored original value if no change was made
          delete originalQuestionRefs.current[cellKey];
        }
      } else if (isNewIssue && !textareaValue.trim()) {
        // Это временная пустая строка для добавления - удаляем её если ничего не было написано
        setIssues((prevIssues) => prevIssues.filter((i) => i.id !== issueId));
        setShowAddIssueRowCompat(false);
      }
      return; // Вопросы обновляются отдельно
    } else {
      updateToSave = issue.updates.find((u) => u.date === columnDate) ?? null;

      // Если обновления нет, выходим
      if (!updateToSave) return;

      const isCommentEmpty = !textareaValue.trim();
      const hadOriginalContent = updateToSave.originalComment !== undefined;

      // Если комментарий пуст и это было новое обновление (не было originalComment) - удаляем и выходим
      if (isCommentEmpty && !hadOriginalContent) {
        setIssues((prevIssues) =>
          prevIssues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.filter((u) => u !== updateToSave),
            };
          })
        );
        return;
      }

      // Если комментарий пуст и был originalComment - восстанавливаем исходный текст
      if (isCommentEmpty && hadOriginalContent) {
        const restoredComment = updateToSave.originalComment || updateToSave.comment;

        setIssues((prevIssues) =>
          prevIssues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.map((u) => {
                if (u !== updateToSave) return u;
                // Восстанавливаем исходный комментарий
                return {
                  ...u,
                  comment: restoredComment,
                };
              }),
            };
          })
        );

        // Обновляем значение textarea на восстановленный текст
        const textarea = textareaRefs.current[cellKey];
        if (textarea) {
          textarea.value = restoredComment;
        }

        return;
      }

      // Если контент не изменился - выходим
      if (hadOriginalContent && textareaValue.trim() === (updateToSave.originalComment ?? '').trim()) {
        return; // Контент не изменился, не отправляем на бэкенд
      }
    }

    // Сохраняем на бэкенд
    try {
      const authorId = currentUser?.id;
      if (!authorId) {
        message.error(t('table.userResolveFailed'));
        return;
      }

      // Проверяем, был ли выбран статус через меню (сохранен в data-атрибуте textarea)
      const textarea = textareaRefs.current[cellKey];
      const pendingStatusType = (textarea as any)?.__pendingStatusType;

      // Парсим команду из комментария
      const { text: cleanedComment, status: statusType, hasCommand } = parseCommand(textareaValue);

      // If comment is empty after parsing, use the original comment with the command
      // (the command will be shown as part of the comment)
      const commentToSend = cleanedComment.trim() || textareaValue.trim();

      if (!commentToSend) {
        message.warning({
          content: '⚠ Добавьте текст перед сохранением',
          duration: 2,
          style: { marginTop: '20px' },
        });
        setShowAutocomplete(false);
        setActiveCellKeyCompat(null);
        return;
      }

      // Определяем статус для отправки:
      // 1. Если есть pendingStatusType (выбран через меню) - используем его
      // 2. Иначе если есть команда - используем статус из команды
      // 3. Иначе null
      const statusToSend = pendingStatusType || (hasCommand ? statusType : null);

      // Очищаем pendingStatusType после использования
      if (textarea && (textarea as any).__pendingStatusType) {
        delete (textarea as any).__pendingStatusType;
      }

      // Проверяем, это редактирование существующего или создание нового
      const isEditing = updateToSave?.id && !updateToSave.id.startsWith('temp-');

      let response: any;

      if (isEditing) {
        // Редактирование существующего комментария - отправляем PUT запрос
        // Не передаем дату - бэкенд оставит существующую дату без изменений
        const requestData: any = {
          comment: commentToSend,
          status_type: statusToSend,
        };

        response = await issueUpdateAPI.update(updateToSave.id!, requestData);
      } else {
        // Создание нового комментария - отправляем POST запрос
        // Бэкенд всегда установит created_at автоматически
        const requestData: any = {
          issue_id: issueId,
          author_id: authorId,
          comment: commentToSend,
          status_type: statusToSend,
        };

        response = await issueUpdateAPI.create(requestData);
      }

      // Получаем обновленные данные из ответа бэкенда
      const savedStatus = response.data?.update;
      const finalComment = savedStatus?.comment || commentToSend;
      const finalStatusTypeFromBackend = savedStatus?.status_type || statusToSend;
      const finalId = savedStatus?.id;
      const finalCreatedAt = savedStatus?.created_at;
      const finalResponsibles = savedStatus?.responsibles || [];
      const issueIsInSprintFromBackend = savedStatus?.issue_is_in_sprint;

      // Auto-sync sprint badge: backend may have flipped issue.is_in_sprint to true
      if (!isEditing && issueIsInSprintFromBackend === true) {
        setIssues((prevIssues) =>
          prevIssues.map((i) =>
            i.id === issueId && !i.is_in_sprint
              ? { ...i, is_in_sprint: true, isInSprint: true }
              : i
          )
        );
      }

      // Конвертируем created_at в формат date (DD.MM.YYYY)
      let finalDate = columnDate;
      if (finalCreatedAt && isToday) {
        const dateObj = new Date(finalCreatedAt);
        const day = String(dateObj.getDate()).padStart(2, '0');
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const year = dateObj.getFullYear();
        finalDate = `${day}.${month}.${year}`;
      }

      // После успешного сохранения, обновляем дату и originalComment в памяти
      if (isToday && updateToSave) {
        setIssues((prevIssues) =>
          prevIssues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.map((u) => {
                // Используем ID обновления для точной идентификации
                const isTargetUpdate = updateToSave!.id ? u.id === updateToSave!.id : u.date === updateDateInStore;
                return isTargetUpdate
                  ? {
                      ...u,
                      id: finalId,
                      createdAt: finalCreatedAt,
                      date: finalDate, // Обновляем date с 'today' на реальную дату
                      comment: finalComment,
                      originalComment: finalComment,
                      statusType: finalStatusTypeFromBackend,
                      responsibles: finalResponsibles,
                    } as DailyUpdate
                  : u;
              }),
            };
          })
        );
      } else {
        // Для остальных дат обновляем comment и originalComment
        // Используем ID обновления для точной идентификации (если есть)
        setIssues((prevIssues) =>
          prevIssues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.map((u) => {
                const isTargetUpdate = updateToSave && updateToSave.id
                  ? u.id === updateToSave.id  // Если есть ID, используем его
                  : u.date === columnDate;    // Иначе используем дату (для совместимости)

                return isTargetUpdate
                  ? {
                      ...u,
                      id: finalId,
                      createdAt: savedStatus?.created_at,
                      // date оставляем как есть - не обновляем
                      date: u.date,
                      comment: finalComment,
                      originalComment: finalComment,
                      statusType: finalStatusTypeFromBackend,
                      responsibles: finalResponsibles,
                    }
                  : u;
              }),
            };
          })
        );
      }

      // Обновляем значение в textarea на очищенный комментарий (без команды)
      // Используем уже объявленную переменную textarea выше
      if (textarea) {
        textarea.value = finalComment;
      }

      // Show success notification
      message.success({
        content: '✓ Обновление сохранено',
        duration: 2,
        style: {
          marginTop: '20px',
        },
      });
    } catch (error) {
      console.error('Failed to save update:', error);
      // Show error notification
      message.error({
        content: '✗ Ошибка при сохранении',
        duration: 2,
        style: {
          marginTop: '20px',
        },
      });
    }

    setShowAutocomplete(false);
    setActiveCellKeyCompat(null);

    // Закрываем меню статусов при потере фокуса
    hideStatusMenu();
  };

  const cellWidth = 450;
  const questionColumnWidth = 525;
  const codeColumnWidth = 100;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={issues.filter((i) => i.id !== 'permanent-new-issue-row').map((i) => i.id)}
        strategy={verticalListSortingStrategy}
      >
        <div style={{ flex: 1, overflow: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', backgroundColor: '#fff', width: '100%' }}>
          {/* Фильтры (скрыты в readOnly режиме) */}
          {!readOnly && (
            <div style={{ marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
              <Button
                type={filterAssignedToMe ? 'primary' : 'default'}
                onClick={() => setFilterAssignedToMe(!filterAssignedToMe)}
              >
                {t('table.assignedToMe')}
              </Button>
              <Button
                type={filterInSprint ? 'primary' : 'default'}
                onClick={() => setFilterInSprint(!filterInSprint)}
              >
                {t('table.inSprint')}
              </Button>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', color: '#595959' }}>{t('table.created')}:</span>
                <DatePicker
                  placeholder={t('table.from')}
                  value={filterCreatedDateFrom ? dayjs(filterCreatedDateFrom) : null}
                  onChange={(date) => setFilterCreatedDateFrom(date ? date.format('YYYY-MM-DD') : null)}
                  format="DD.MM.YYYY"
                />
                <DatePicker
                  placeholder={t('table.to')}
                  value={filterCreatedDateTo ? dayjs(filterCreatedDateTo) : null}
                  onChange={(date) => setFilterCreatedDateTo(date ? date.format('YYYY-MM-DD') : null)}
                  format="DD.MM.YYYY"
                />
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', color: '#595959' }}>{t('stats.dueDate')}:</span>
                <DatePicker
                  placeholder={t('table.from')}
                  value={filterDueDateFrom ? dayjs(filterDueDateFrom) : null}
                  onChange={(date) => setFilterDueDateFrom(date ? date.format('YYYY-MM-DD') : null)}
                  format="DD.MM.YYYY"
                />
                <DatePicker
                  placeholder={t('table.to')}
                  value={filterDueDateTo ? dayjs(filterDueDateTo) : null}
                  onChange={(date) => setFilterDueDateTo(date ? date.format('YYYY-MM-DD') : null)}
                  format="DD.MM.YYYY"
                />
              </div>
              <Button
                type="primary"
                onClick={() => {
                  if (onDateFilterSearch) {
                    onDateFilterSearch({
                      createdFrom: filterCreatedDateFrom,
                      createdTo: filterCreatedDateTo,
                      dueFrom: filterDueDateFrom,
                      dueTo: filterDueDateTo,
                    });
                  }
                }}
              >
                {t('common.search')}
              </Button>
            </div>
          )}

          {/* Таблица с скругленными углами */}
          <div style={{ position: 'relative', width: '100%' }}>
            {/* Заголовки столбцов с относительным позиционированием для абсолютной кнопка */}
            <div
              style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#fff', width: '100%' }}
            >
              <div
                style={{ display: 'flex', marginBottom: '0', position: 'relative', width: '100%' }}
                onMouseEnter={() => setHoverTableHeaderCompat(true)}
                onMouseLeave={() => setHoverTableHeaderCompat(false)}
              >
                {/* Пустая колонка для столбца с кнопками +/- (показывается только если есть вложенные задачи) */}
                {(() => {
                  const hasChildIssues = issues.some(issue => issue.parent_id);
                  if (!hasChildIssues) return null;

                  const getIssueLevel = (issue: Issue): number => {
                    let level = 0;
                    let currentIssue = issue;
                    while (currentIssue.parent_id) {
                      level++;
                      currentIssue = issues.find(i => i.id === currentIssue.parent_id) || currentIssue;
                      if (level > 10) break;
                    }
                    return level;
                  };

                  const maxLevel = Math.max(0, ...issues.map(getIssueLevel));
                  const hierarchyColumnWidth = 30 + maxLevel * 16;

                  return (
                    <div
                      style={{
                        width: `${hierarchyColumnWidth}px`,
                        height: '70px',
                        borderRight: '1px solid #d9d9d9',
                        borderBottom: '1px solid #d9d9d9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#f0f2f5',
                        flexShrink: 0,
                        position: 'sticky',
                        left: 0,
                        zIndex: 11,
                        borderTopLeftRadius: '8px',
                      }}
                    />
                  );
                })()}

                {/* Колонка с кодом задачи */}
                {!hiddenColumns.has('code') && (() => {
                  const hasChildIssues = issues.some(issue => issue.parent_id);
                  const getIssueLevel = (issue: Issue): number => {
                    let level = 0;
                    let currentIssue = issue;
                    while (currentIssue.parent_id) {
                      level++;
                      currentIssue = issues.find(i => i.id === currentIssue.parent_id) || currentIssue;
                      if (level > 10) break;
                    }
                    return level;
                  };
                  const maxLevel = hasChildIssues ? Math.max(0, ...issues.map(getIssueLevel)) : 0;
                  const hierarchyColumnWidth = hasChildIssues ? 30 + maxLevel * 16 : 0;

                  return (
                  <div
                    style={{
                      width: `${codeColumnWidth}px`,
                      height: '70px',
                      borderRight: '1px solid #d9d9d9',
                      borderBottom: '1px solid #d9d9d9',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 'bold',
                      backgroundColor: '#f0f2f5',
                      flexShrink: 0,
                      padding: '8px',
                      position: 'sticky',
                      left: hierarchyColumnWidth,
                      zIndex: 11,
                      fontSize: '12px',
                      borderTopLeftRadius: hasChildIssues ? '0' : '8px',
                    }}
                  >
                    <span>№</span>
                  </div>
                  );
                })()}

                {/* Колонка "Вопрос" */}
                {(() => {
                  const hasChildIssues = issues.some(issue => issue.parent_id);
                  const getIssueLevel = (issue: Issue): number => {
                    let level = 0;
                    let currentIssue = issue;
                    while (currentIssue.parent_id) {
                      level++;
                      currentIssue = issues.find(i => i.id === currentIssue.parent_id) || currentIssue;
                      if (level > 10) break;
                    }
                    return level;
                  };
                  const maxLevel = hasChildIssues ? Math.max(0, ...issues.map(getIssueLevel)) : 0;
                  const hierarchyColumnWidth = hasChildIssues ? 30 + maxLevel * 16 : 0;

                  return (
                <div
                  style={{
                    ...(hiddenColumns.has('last') && hiddenColumns.has('today')
                      ? { flex: 1, minWidth: 0 }
                      : { width: `${questionColumnWidth}px`, flexShrink: 0 }
                    ),
                    height: '70px',
                    borderRight: '1px solid #d9d9d9',
                    borderBottom: '1px solid #d9d9d9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontWeight: 'bold',
                    backgroundColor: '#f0f2f5',
                    padding: '8px',
                    position: 'sticky',
                    left: hiddenColumns.has('code')
                      ? hierarchyColumnWidth
                      : (codeColumnWidth + hierarchyColumnWidth),
                    zIndex: 11,
                    borderTopLeftRadius: (hiddenColumns.has('code') && !hasChildIssues) ? '8px' : '0px',
                  }}
                >
                  <span>{t('issueTable.question')} {projectName && `${projectName}`}</span>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    {projectId && !readOnly && <ColumnVisibilityMenu projectId={projectId} columns={projectColumns} hiddenColumns={hiddenColumns} onToggleVisibility={handleToggleColumnVisibility} />}
                  </div>
                </div>
                  );
                })()}

                {/* Заголовки дат */}
                {columnHeaders.slice(1).map((header, index, visibleHeaders) => {
                  // Скрываем колонку "Предыдущие комментарии" если она скрыта
                  if (header.date === 'last' && hiddenColumns.has('last')) {
                    return null;
                  }
                  // Скрываем колонку "Сегодня" если она скрыта
                  if (header.date === 'today' && hiddenColumns.has('today')) {
                    return null;
                  }

                  const isLastColumn = index === visibleHeaders.length - 1;

                  return (
                    <div
                      key={header.label}
                      style={{
                        ...(getColumnWidth(header.date) !== undefined
                          ? { width: `${getColumnWidth(header.date)}px`, flexShrink: 0 }
                          : { flex: 1, minWidth: 0 }
                        ),
                        height: '70px',
                        borderRight: isLastColumn ? 'none' : '1px solid #d9d9d9',
                        borderBottom: '1px solid #d9d9d9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 'bold',
                        backgroundColor: '#f0f2f5',
                        fontSize: '16px',
                        padding: '8px',
                        textAlign: 'center',
                        position: 'relative',
                        borderTopRightRadius: isLastColumn ? '8px' : '0px',
                      }}
                    >
                      {header.label}
                    </div>
                  );
                })}

              </div>

              {/* Кнопка плюс в пересечении заголовков и первой ячейки */}
              {canAddComment && (
                <div
                  style={{
                    position: 'absolute',
                    top: '70px',
                    left: hiddenColumns.has('code') ? '0px' : `${codeColumnWidth / 2 + 50}px`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: 100,
                    pointerEvents: 'auto',
                    transition: 'opacity 0.2s ease',
                    opacity: hoverTableHeader || hoverButton ? 1 : 0.45,
                  }}
                  onMouseEnter={() => setHoverButtonCompat(true)}
                  onMouseLeave={() => setHoverButtonCompat(false)}
                >
                  <Button
                  type="text"
                  shape="circle"
                  size="large"
                  icon={showAddIssueRowUI ? <DeleteOutlined /> : <PlusOutlined />}
                  onClick={() => {
                    if (!showAddIssueRowUI) {
                      // Добавляем пустую строку для добавления нового вопроса
                      setIssues((prevIssues) => {
                        const newEmptyIssue = {
                          id: Math.random().toString(36).substr(2, 9),
                          question: '',
                          updates: [],
                          isTemporary: true,
                        };
                        return [newEmptyIssue, ...prevIssues];
                      });
                      setShowAddIssueRowCompat(true);
                      // Устанавливаем фокус на новую строку после её добавления
                      setTimeout(() => {
                        // Найдем новый input и установим фокус
                        const textareas = document.querySelectorAll('textarea');
                        if (textareas.length > 0) {
                          (textareas[0] as HTMLTextAreaElement).focus();
                        }
                      }, 100);
                    } else {
                      // Скрываем строку добавления
                      setIssues((prevIssues) => prevIssues.filter((i) => !i.isTemporary));
                      setShowAddIssueRowCompat(false);
                    }
                  }}
                  title={showAddIssueRowUI ? t('issueTable.hideAddRow') : t('issueTable.addIssue')}
                  style={{
                    backgroundColor: 'rgb(38 151 255 / 77%)',
                    color: 'rgb(255 255 255)',
                    fontSize: '18px',
                    width: '40px',
                    height: '40px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '50%',
                    transition: 'all 0.3s ease',
                    transform: 'scale(0.85)',
                  }}
                  />
                </div>
              )}
            </div>

            {/* Строки с данными */}
            {(() => {
              // Функция для переключения сворачивания/разворачивания
              const toggleCollapse = (parentId: string) => {
                setCollapsedParents(prev => {
                  const newSet = new Set(prev);
                  if (newSet.has(parentId)) {
                    newSet.delete(parentId);
                  } else {
                    newSet.add(parentId);
                  }
                  return newSet;
                });
              };

              // Функция для вычисления уровня вложенности задачи
              const getIssueLevel = (issue: Issue): number => {
                let level = 0;
                let currentIssue = issue;
                while (currentIssue.parent_id) {
                  level++;
                  currentIssue = issues.find(i => i.id === currentIssue.parent_id) || currentIssue;
                  if (level > 10) break; // Защита от бесконечного цикла
                }
                return level;
              };

              // Проверяем есть ли в проекте задачи с вложениями
              const hasChildIssues = issues.some(issue => issue.parent_id);

              // Вычисляем максимальный уровень вложенности для определения ширины столбца
              const maxLevel = Math.max(0, ...issues.map(getIssueLevel));
              const hierarchyColumnWidth = hasChildIssues ? 30 + maxLevel * 16 : 0;

              // Рекурсивная функция для проверки, виден ли issue (учитывает всех родителей)
              const isIssueVisible = (issue: Issue): boolean => {
                // Check collapse state first
                if (issue.parent_id) {
                  const parent = issues.find(i => i.id === issue.parent_id);
                  if (parent && collapsedParents.has(issue.parent_id)) return false;
                  if (parent && !isIssueVisible(parent)) return false;
                }

                // Apply filters
                // Filter: Assigned to me (check issue responsibles + LATEST update responsible only)
                if (filterAssignedToMe && currentUser) {
                  const isIssueResponsible = issue.responsibles?.some(r => r.id === currentUser.id);

                  // Check ONLY latest update (most recent by date)
                  let hasLatestUpdateWithMe = false;
                  if (issue.updates && issue.updates.length > 0) {
                    const sortedUpdates = [...issue.updates].sort((a, b) => {
                      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                      return dateB - dateA; // Descending (newest first)
                    });
                    const latestUpdate = sortedUpdates[0];
                    hasLatestUpdateWithMe = latestUpdate.responsibles?.some(r => r.id === currentUser.id) || false;
                  }

                  if (!isIssueResponsible && !hasLatestUpdateWithMe) return false;
                }

                // Filter: In sprint (client-side)
                if (filterInSprint) {
                  if (!issue.isInSprint && !issue.is_in_sprint) return false;
                }

                // Date filters removed - handled by backend via onDateFilterSearch

                return true;
              };

              // Фильтруем видимые задачи
              const visibleIssues = issues.filter(isIssueVisible);

              // Проверяем, есть ли сохранённые вопросы
              const hasSavedIssues = issues.some(issue => !issue.isTemporary);

              // Добавляем постоянную строку для нового вопроса в конец если есть сохранённые вопросы и есть права
              const issuesToRender = hasSavedIssues && canAddComment
                ? [...visibleIssues, {
                    id: 'permanent-new-issue-row',
                    question: permanentRowQuestion,
                    updates: [],
                    isTemporary: true,
                  } as Issue]
                : visibleIssues;

              return issuesToRender.map((issue, issueIndex, sortedIssues) => {
                // Проверяем, является ли эта задача родительской
                const isParent = issues.some(i => i.parent_id === issue.id);
                const isCollapsed = collapsedParents.has(issue.id);
                const level = getIssueLevel(issue);

                return (
              <IssueTableRow
                key={issue.id}
                issue={issue}
                issueIndex={issueIndex}
                sortedIssues={sortedIssues}
                projectCode={projectCode}
                projectId={projectId}
                projectName={projectName}
                projectColumns={projectColumns}
                hiddenColumns={hiddenColumns}
                columnHeaders={columnHeaders}
                todayStr={todayStr}
                codeColumnWidth={codeColumnWidth}
                questionColumnWidth={questionColumnWidth}
                
                // UI state
                editingCellKey={editingCellKey}
                editingDeadlineId={editingDeadlineId}
                editingCommentDeadlineCellKey={editingCommentDeadlineCellKey}
                statusMenuCellKey={statusMenuCellKey}
                questionActionsMenuIssueId={questionActionsMenuIssueId}
                editingResponsibleCellKey={editingResponsibleCellKey}
                hoveredCellKey={hoveredCellKey}
                responsibleSearchInput={responsibleSearchInput}
                responsibleSearchResults={responsibleSearchResults}
                selectedResponsibleIndex={selectedResponsibleIndex}
                editingIssueResponsibleId={editingIssueResponsibleId}
                issueResponsibleSearchInput={issueResponsibleSearchInput}
                issueResponsibleSearchResults={issueResponsibleSearchResults}
                selectedIssueResponsibleIndex={selectedIssueResponsibleIndex}
                
                // Refs
                textareaRefs={textareaRefs}
                dragListeners={dragListeners}
                
                // Handlers
                onCellChange={handleCellChange}
                onCellBlur={handleCellBlurByKey}
                onPaste={handlePaste}
                onQuestionChange={(issueId, value) => handleCellChange(issueId, null, value)}
                onDeadlineChange={async (issueId, dateStr) => {
                  try {
                    // Update on backend
                    await issueAPI.update(issueId, { due_date: dateStr });
                    // Update local state
                    setIssues((prevIssues) =>
                      prevIssues.map((issue) =>
                        issue.id === issueId ? { ...issue, due_date: dateStr ?? undefined } : issue
                      )
                    );
                    message.success(t('issuePanel.dueUpdated'));
                  } catch (error) {
                    console.error('Failed to update deadline:', error);
                    message.error(t('issuePanel.dueUpdateFailed'));
                  } finally {
                    setEditingDeadlineIdCompat(null);
                  }
                }}
                onParentChange={async (issueId, parentId) => {
                  try {
                    // Функция для получения уровня задачи
                    const getIssueLevel = (issue: Issue): number => {
                      let lvl = 0;
                      let currentIssue = issue;
                      while (currentIssue.parent_id) {
                        lvl++;
                        currentIssue = issues.find(i => i.id === currentIssue.parent_id) || currentIssue;
                        if (lvl > 10) break;
                      }
                      return lvl;
                    };

                    // Функция для получения всех потомков задачи (дети, внуки и т.д.)
                    const getAllDescendants = (taskId: string): string[] => {
                      const descendants: string[] = [];
                      const children = issues.filter(i => i.parent_id === taskId);

                      children.forEach(child => {
                        descendants.push(child.id);
                        descendants.push(...getAllDescendants(child.id));
                      });

                      return descendants;
                    };

                    const currentIssue = issues.find(i => i.id === issueId);
                    if (!currentIssue) return;

                    const oldParentId = currentIssue.parent_id;
                    const oldLevel = getIssueLevel(currentIssue);

                    // Update on backend
                    await issueAPI.update(issueId, { parent_id: parentId });

                    // Вычисляем новый уровень после изменения parent_id
                    const newIssue = { ...currentIssue, parent_id: parentId };
                    const newLevel = parentId ? getIssueLevel(issues.find(i => i.id === parentId)!) + 1 : 0;

                    // Проверяем, снимается ли дочерность (уровень уменьшается)
                    const isUnindenting = newLevel < oldLevel;

                    if (isUnindenting) {
                      // Снятие дочерности - проверяем нужно ли перемещать

                      // Создаем временный массив с обновленным parent_id для корректного вычисления уровней
                      const tempIssues = issues.map((issue) =>
                        issue.id === issueId ? { ...issue, parent_id: parentId } : issue
                      );

                      // Функция для вычисления уровня во временном массиве
                      const getTempLevel = (issue: Issue): number => {
                        let lvl = 0;
                        let currentIssue = issue;
                        while (currentIssue.parent_id) {
                          lvl++;
                          currentIssue = tempIssues.find(i => i.id === currentIssue.parent_id) || currentIssue;
                          if (lvl > 10) break;
                        }
                        return lvl;
                      };

                      const currentIndex = tempIssues.findIndex(i => i.id === issueId);

                      // Ищем первую задачу того же нового уровня ниже текущей позиции
                      // Игнорируем задачи с уровнем больше newLevel (они остаются внутри родителя)
                      let targetIssue: Issue | null = null;
                      for (let i = currentIndex + 1; i < tempIssues.length; i++) {
                        const candidate = tempIssues[i];
                        const candidateLevel = getTempLevel(candidate);

                        // Нашли задачу того же уровня - это наша цель
                        if (candidateLevel === newLevel) {
                          targetIssue = candidate;
                          break;
                        }

                        // Если встретили задачу меньшего уровня (более высокого уровня в иерархии),
                        // останавливаемся - дальше идти не нужно
                        if (candidateLevel < newLevel) {
                          break;
                        }

                        // Если уровень больше - пропускаем (это вложенные задачи)
                      }

                      if (targetIssue) {
                        // Нашли задачу того же уровня ниже - нужно переместить
                        const descendantIds = getAllDescendants(issueId);
                        const allMovingIds = [issueId, ...descendantIds];

                        // Update parent_id on backend
                        await issueAPI.update(issueId, { parent_id: parentId });

                        // Переранжируем через API (передаем insert_before_id)
                        if (projectId) {
                          await issueAPI.updateOrder(projectId, issueId, targetIssue.id);
                        }

                        // Обновляем локальное состояние
                        setIssues((prevIssues) => {
                          const updatedIssues = prevIssues.map((issue) =>
                            issue.id === issueId ? { ...issue, parent_id: parentId } : issue
                          );

                          // Извлекаем перемещаемую группу задач (задача + все потомки)
                          const movingIssues = updatedIssues.filter(i => allMovingIds.includes(i.id));
                          const remainingIssues = updatedIssues.filter(i => !allMovingIds.includes(i.id));

                          // Находим позицию для вставки в оставшемся массиве
                          const insertIndex = remainingIssues.findIndex(i => i.id === targetIssue!.id);

                          // Вставляем группу на новую позицию (перед targetIssue)
                          const result = [
                            ...remainingIssues.slice(0, insertIndex),
                            ...movingIssues,
                            ...remainingIssues.slice(insertIndex)
                          ];

                          return result;
                        });
                      } else {
                        // Не нашли задачу того же уровня ниже - просто обновляем parent_id
                        await issueAPI.update(issueId, { parent_id: parentId });

                        setIssues((prevIssues) =>
                          prevIssues.map((issue) =>
                            issue.id === issueId ? { ...issue, parent_id: parentId } : issue
                          )
                        );
                      }
                    } else {
                      // Удочерение (увеличение уровня) - не перемещаем
                      await issueAPI.update(issueId, { parent_id: parentId });

                      setIssues((prevIssues) =>
                        prevIssues.map((issue) =>
                          issue.id === issueId ? { ...issue, parent_id: parentId } : issue
                        )
                      );
                    }

                    if (parentId) {
                      message.success(t('table.becameChild'));
                    } else {
                      message.success(t('table.becameRoot'));
                    }
                  } catch (error) {
                    console.error('Failed to update parent_id:', error);
                    message.error(t('table.hierarchyUpdateFailed'));
                  }
                }}
                onCommentDeadlineChange={async (issueId, updateId, dateStr) => {
                  try {
                    // Update on backend
                    await issueUpdateAPI.update(updateId, { due_date: dateStr });
                    // Update local state
                    setIssues((prevIssues) =>
                      prevIssues.map((issue) =>
                        issue.id === issueId
                          ? {
                              ...issue,
                              updates: issue.updates.map((update) =>
                                update.id === updateId ? { ...update, due_date: dateStr } : update
                              ),
                            }
                          : issue
                      )
                    );
                    message.success(t('table.commentDueUpdated'));
                  } catch (error) {
                    console.error('Failed to update comment deadline:', error);
                    message.error(t('table.commentDueFailed'));
                  } finally {
                    setEditingCommentDeadlineCellKey(null);
                  }
                }}
                onCommentDeadlineEditingChange={(cellKey) => {
                  setEditingCommentDeadlineCellKey(cellKey);
                }}
                onStatusChange={handleChangeStatus}
                onSetResponsible={(issueId, date, responsible) => {
                  if (!date) return Promise.resolve();
                  // Find the update for this issue and date to get the updateId
                  const issue = issues.find((i) => i.id === issueId);
                  if (!issue) return Promise.resolve();

                  let update = null;
                  // For 'last' column, get the actual previous comment
                  if (date === 'last') {
                    update = getPreviousComment(issue, todayStr);
                  } else if (date === 'today' || date === todayStr) {
                    // For today's date, find by either 'today' or the actual date string
                    update = issue.updates.find((u) => u.date === 'today' || u.date === todayStr);
                  } else {
                    // For other dates, find the exact update
                    update = issue.updates.find((u) => u.date === date);
                  }

                  const updateId = update?.id;
                  return handleSetResponsible(issueId, updateId, responsible.id, responsible.name, responsible.account);
                }}
                onRemoveResponsible={(issueId, updateId, responsibleId) => {
                  handleRemoveResponsible(issueId, updateId, responsibleId);
                }}
                onResponsibleSearchChange={handleResponsibleSearch}
                onResponsibleSearchSelect={async (issueId, updateId, user) => {
                  await handleSetResponsible(issueId, updateId, user.id, user.name, user.account);
                }}
                onResponsibleEditingChange={(cellKey) => {
                  setEditingResponsibleCellKeyCompat(cellKey);
                  // Clear search results when closing the search field
                  if (!cellKey) {
                    setResponsibleSearchInputCompat('');
                    setResponsibleSearchResultsCompat([]);
                  }
                }}
                onSetIssueResponsible={async (issueId: string, user: any) => {
                  await handleSetIssueResponsible(issueId, user.id, user.name, user.account);
                }}
                onRemoveIssueResponsible={async (issueId, responsibleId) => {
                  await handleRemoveIssueResponsible(issueId, responsibleId);
                }}
                onIssueResponsibleSearchChange={handleIssueResponsibleSearch}
                onIssueResponsibleSearchSelect={async (issueId, user) => {
                  await handleSetIssueResponsible(issueId, user.id, user.name, user.account);
                  setEditingIssueResponsibleId(null);
                  setIssueResponsibleSearchInput('');
                  setIssueResponsibleSearchResults([]);
                }}
                onIssueResponsibleEditingChange={(issueId) => {
                  setEditingIssueResponsibleId(issueId);
                  // Clear search results when closing the search field
                  if (!issueId) {
                    setIssueResponsibleSearchInput('');
                    setIssueResponsibleSearchResults([]);
                  }
                }}
                onStatusMenuOpen={setStatusMenuCellKeyCompat}
                onQuestionActionsMenuOpen={setQuestionActionsMenuIssueIdCompat}
                onEditingCellChange={setEditingCellKeyCompat}
                onEditingDeadlineIdChange={setEditingDeadlineIdCompat}
                onHoverCellChange={setHoveredCellKeyCompat}
                onAppendCommentForToday={handleAppendCommentForToday}
                onAddNewIssue={(currentIssueId, newIssue) => {
                  setIssues((prevIssues) => {
                    // Находим индекс текущего issue
                    const currentIndex = prevIssues.findIndex(i => i.id === currentIssueId);
                    if (currentIndex !== -1) {
                      const updated = [...prevIssues];
                      // Вставляем новую строку сразу после текущей
                      updated.splice(currentIndex + 1, 0, newIssue as Issue);
                      return updated;
                    }
                    return prevIssues;
                  });

                  // Устанавливаем фокус на новую задачу
                  setFocusIssueId(newIssue.id);
                }}
                onCreateSubQuestion={(parentIssueId) => {
                  // Сбрасываем editingCellKey чтобы меню не переоткрылось
                  stopEditing();

                  // Создаем новую временную задачу с parent_id
                  const newSubQuestion: Issue = {
                    id: Math.random().toString(36).substr(2, 9),
                    question: '',
                    updates: [],
                    isTemporary: true,
                    parent_id: parentIssueId,
                  } as Issue;

                  setIssues((prevIssues) => {
                    // Находим индекс родительского вопроса
                    const parentIndex = prevIssues.findIndex(i => i.id === parentIssueId);
                    if (parentIndex !== -1) {
                      const updated = [...prevIssues];
                      // Вставляем новую строку сразу после родительского вопроса
                      updated.splice(parentIndex + 1, 0, newSubQuestion);
                      return updated;
                    }
                    return prevIssues;
                  });

                  // Автоматически разворачиваем родителя
                  setCollapsedParents(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(parentIssueId);
                    return newSet;
                  });

                  // Устанавливаем фокус на новую подзадачу
                  setFocusIssueId(newSubQuestion.id);

                  // QuestionActionsMenu will handle closing itself
                }}
                onEscalate={async (issueId) => {
                  // Сбрасываем editingCellKey чтобы меню не переоткрылось
                  stopEditing();

                  // Call handleEscalate with issueId directly
                  // QuestionActionsMenu will handle closing itself
                  await handleEscalate(issueId); // Pass issueId directly
                }}
                onDelegate={async (issueId) => {
                  // Сбрасываем editingCellKey чтобы меню не переоткрылось
                  stopEditing();

                  // Call handleDelegate with issueId directly
                  // QuestionActionsMenu will handle closing itself
                  await handleDelegate(issueId); // Pass issueId directly
                }}
                onShare={async (issueId) => {
                  // Сбрасываем editingCellKey чтобы меню не переоткрылось
                  stopEditing();

                  // Open share modal
                  setSharingIssueId(issueId);
                  setShareModalOpen(true);
                }}
                onMarkAsBug={async (issueId) => {
                  // Сбрасываем editingCellKey чтобы меню не переоткрылось
                  stopEditing();

                  // Call handleMarkAsBug with issueId
                  // QuestionActionsMenu will handle closing itself
                  await handleMarkAsBug(issueId);
                }}
                onMarkAsRoutine={async (issueId) => {
                  // Сбрасываем editingCellKey чтобы меню не переоткрылось
                  stopEditing();

                  // Call handleMarkAsRoutine with issueId
                  // QuestionActionsMenu will handle closing itself
                  await handleMarkAsRoutine(issueId);
                }}
                onRemoveIssue={handleRemoveIssue}
                onIssueUpdate={handleIssueUpdate}
                onMouseEnter={() => setHoverTableHeaderCompat(true)}
                onMouseLeave={() => setHoverTableHeaderCompat(false)}
                onDragListenersChange={(listeners, attributes) => setDragListener(issue.id, listeners, attributes)}
                getColumnWidth={getColumnWidth}

                // Hierarchy props
                hasChildIssues={hasChildIssues}
                isParent={isParent}
                isCollapsed={isCollapsed}
                level={level}
                hierarchyColumnWidth={hierarchyColumnWidth}
                onToggleCollapse={() => toggleCollapse(issue.id)}

                // Permissions
                canEditComment={canEditComment}
                userPermission={userPermission}
                currentUserId={currentUser?.id || null}
                readOnly={readOnly}
              />
                );
              });
            })()}

            {/* Три пустых неактивных строки в конце таблицы */}
            {[1, 2, 3].map((emptyRowIndex) => {
              const hasChildIssues = issues.some(issue => issue.parent_id);
              const getIssueLevel = (issue: Issue): number => {
                let level = 0;
                let currentIssue = issue;
                while (currentIssue.parent_id) {
                  level++;
                  currentIssue = issues.find(i => i.id === currentIssue.parent_id) || currentIssue;
                  if (level > 10) break;
                }
                return level;
              };
              const maxLevel = hasChildIssues ? Math.max(0, ...issues.map(getIssueLevel)) : 0;
              const hierarchyColumnWidth = hasChildIssues ? 30 + maxLevel * 16 : 0;

              return (
                <div key={`empty-row-${emptyRowIndex}`} style={{ display: 'flex', width: '100%' }}>
                  {/* Колонка иерархии */}
                  {hasChildIssues && (
                    <div
                      style={{
                        width: `${hierarchyColumnWidth}px`,
                        minHeight: '60px',
                        borderRight: '1px solid #d9d9d9',
                        borderBottom: '1px solid #d9d9d9',
                        backgroundColor: '#fafafa',
                        flexShrink: 0,
                      }}
                    />
                  )}

                  {/* Колонка с кодом */}
                  {!hiddenColumns.has('code') && (
                    <div
                      style={{
                        width: `${codeColumnWidth}px`,
                        minHeight: '60px',
                        borderRight: '1px solid #d9d9d9',
                        borderBottom: '1px solid #d9d9d9',
                        backgroundColor: '#fafafa',
                        flexShrink: 0,
                        position: 'sticky',
                        left: hasChildIssues ? `${hierarchyColumnWidth}px` : 0,
                        zIndex: 9,
                      }}
                    />
                  )}

                  {/* Колонка "Вопрос" */}
                  <div
                    style={{
                      ...(hiddenColumns.has('last') && hiddenColumns.has('today')
                        ? { flex: 1, minWidth: 0 }
                        : { width: `${questionColumnWidth}px`, flexShrink: 0 }
                      ),
                      minHeight: '60px',
                      borderRight: '1px solid #d9d9d9',
                      borderBottom: '1px solid #d9d9d9',
                      backgroundColor: '#fafafa',
                      position: 'sticky',
                      left: hiddenColumns.has('code')
                        ? (hasChildIssues ? `${hierarchyColumnWidth}px` : 0)
                        : (hasChildIssues ? `${codeColumnWidth + hierarchyColumnWidth}px` : `${codeColumnWidth}px`),
                      zIndex: 9,
                      display: 'flex',
                      alignItems: 'center',
                      padding: '8px',
                      color: '#999',
                      fontSize: '14px',
                    }}
                  >
                    Вопрос отсутствует
                  </div>

                  {/* Колонки дат */}
                  {columnHeaders.slice(1).map((header, index, visibleHeaders) => {
                    if (header.date === 'last' && hiddenColumns.has('last')) return null;
                    if (header.date === 'today' && hiddenColumns.has('today')) return null;

                    const isLastColumn = index === visibleHeaders.length - 1;

                    return (
                      <div
                        key={`${header.label}-empty-${emptyRowIndex}`}
                        style={{
                          ...(getColumnWidth(header.date) !== undefined
                            ? { width: `${getColumnWidth(header.date)}px`, flexShrink: 0 }
                            : { flex: 1, minWidth: 0 }
                          ),
                          minHeight: '60px',
                          borderRight: isLastColumn ? 'none' : '1px solid #d9d9d9',
                          borderBottom: '1px solid #d9d9d9',
                          backgroundColor: '#fafafa',
                          display: 'flex',
                          alignItems: 'center',
                          padding: '8px',
                          color: '#999',
                          fontSize: '14px',
                        }}
                      >
                        Нет комментариев
                      </div>
                    );
                  })}
                </div>
              );
            })}

          </div>

          {/* Command Autocomplete Tooltip */}
          {showAutocompleteUI && activeCellKey && (
            <CommandAutocomplete
              isVisible={showAutocompleteUI}
              inputValue={textareaRefs.current[activeCellKey]?.value || ''}
              cursorPosition={cursorPos}
              onCommandSelect={(cmd, completedText) => {
                // activeCellKey format: `${issue.id}-${header.date}`
                // But issue.id can contain dashes (it's a UUID), so split from the end
                const parts = activeCellKey.split('-');
                // The last part is either the date or 'today', rest is issueId
                const dateStr = parts[parts.length - 1];
                const issueId = parts.slice(0, -1).join('-');

                // Update the textarea value directly first
                const textarea = textareaRefs.current[activeCellKey];
                if (textarea) {
                  textarea.value = completedText;
                }

                // Then update state
                handleCellChange(issueId, dateStr === 'null' ? null : dateStr, completedText);
                setShowAutocomplete(false);
                setActiveCellKeyCompat(null);

                // Focus back on textarea and move cursor to end
                if (textarea) {
                  setTimeout(() => {
                    textarea.focus();
                    textarea.selectionStart = completedText.length;
                    textarea.selectionEnd = completedText.length;
                  }, 0);
                }
              }}
              textareaRef={{
                current: textareaRefs.current[activeCellKey] || null,
              }}
            />
          )}
        </div>

        {/* Escalate Modal */}
        <EscalateModal
          isOpen={escalateModalOpen}
          onClose={() => {
            setEscalateModalOpen(false);
            setEscalatingIssueId(null);
            setProjectInfo(null);
          }}
          onEscalate={(parentProjectData) => escalatingIssueId ? handleEscalate(escalatingIssueId, parentProjectData) : Promise.resolve()}
          projectInfo={projectInfo}
        />

        {/* Delegate Modal */}
        <DelegateModal
          isOpen={delegateModalOpen}
          onClose={() => {
            setDelegateModalOpen(false);
            setDelegatingIssueId(null);
            setProjectInfo(null);
            setChildProjects([]);
          }}
          onDelegate={(childProjectId, childProjectData) =>
            delegatingIssueId ? handleDelegate(delegatingIssueId, childProjectId, childProjectData) : Promise.resolve()
          }
          projectInfo={projectInfo}
          childProjects={childProjects}
        />

        {/* Share Modal */}
        <ShareModal
          isOpen={shareModalOpen}
          onClose={() => {
            setShareModalOpen(false);
            setSharingIssueId(null);
          }}
          onShare={handleShare}
          currentProjectId={projectId}
          companyId={projectCompanyId || ''}
        />
      </SortableContext>
    </DndContext>
  );
};

export default IssueTableContainer;
