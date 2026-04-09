import { useState, useRef, useEffect } from 'react';
import { Button, Spin, DatePicker, Tag, Avatar } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { issueAPI, taskStatusAPI, userAPI } from '../services/api';
import { IssueTableRow } from './IssueTableRow';
import CommandAutocomplete from './CommandAutocomplete';
import ColumnVisibilityMenu from './ColumnVisibilityMenu';
import { parseCommand, getCommandSuggestions } from '../utils/commandParser';
import { getTodayDateString, normalizeDateToUse } from '../utils/dateUtils';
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

interface IssueTableContainerProps {
  issues: Issue[];
  projectCode: string;
  projectId: string;
  projectName: string;
  projectColumns: ProjectColumn[];
  hiddenColumns: Set<string>;
  setHiddenColumns: (columns: Set<string>) => void;
  setIssues: (issues: Issue[] | ((prev: Issue[]) => Issue[])) => void;
}

export const IssueTableContainer: React.FC<IssueTableContainerProps> = ({
  issues,
  projectCode,
  projectId,
  projectName,
  projectColumns,
  hiddenColumns,
  setHiddenColumns,
  setIssues,
}) => {
  const { message } = AntApp.useApp();

  // Get today's date once for use everywhere
  const todayStr = getTodayDateString();

  // Handlers for issue mutations
  const {
    handleSetResponsible,
    handleChangeStatus,
    handleRemoveResponsible,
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
  const setShowAddIssueRowCompat = (show: boolean) => {
    if (show) showAddIssueRow();
    else hideAddIssueRow();
  };
  const setSelectedIssueCompat = selectIssue;

  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const originalQuestionRefs = useRef<Record<string, string>>({});

  // Archive state for appendCommentForToday functionality
  const [archivingIssueId, setArchivingIssueId] = useState<string | null>(null);
  const [archivedComments, setArchivedComments] = useState<Record<string, {
    todayComment: DailyUpdate;
    previousComment: DailyUpdate | null;
  }>>({});

  // Настройка sensors для drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor, {
      distance: 8, // Минимум 8 пикселей перемещения для начала dragging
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
    const headers: ColumnHeader[] = [
      { date: null, label: 'Вопрос' },
      { date: 'last', label: 'Предыдущие комментарии' },
      { date: 'today', label: 'Последний комментарий' },
      { date: 'deadline', label: 'Срок' },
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

  const handleCellChange = (issueId: string, columnDate: string | null, value: string) => {
    // Получаем сегодняшнюю дату в формате ДД.ММ.ГГГГ
    const today = new Date();
    const todayStr = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;

    // Если это сегодня и дата представлена реальной датой, используем 'today' для хранения
    const dateToUse = (columnDate === 'today' || columnDate === todayStr) ? 'today' : columnDate;

    if (columnDate === null) {
      console.log('handleCellChange question:', { issueId, value, allIssueIds: issues.map(i => i.id) });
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

        // Проверяем, существует ли уже обновление на эту дату (ищем и по 'today' и по реальной дате)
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
          return {
            ...issue,
            updates: [
              ...issue.updates,
              {
                date: dateToUse,
                comment: value,
                statusType: 'NORMAL' as StatusType,
                originalComment: undefined, // Новое обновление - undefined означает, что оно новое
              },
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
        let updatedIssues = [...prevIssues];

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
                  statusType: 'NORMAL' as StatusType,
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

  const handleResponsibleSearch = async (query: string, issueId: string, cellDate: string | null) => {
    setResponsibleSearchInputCompat(query);
    if (query.trim()) {
      try {
        const response = await userAPI.search(query);

        // Получаем ответственных для текущей ячейки
        const issue = issues.find((i) => i.id === issueId);
        if (!issue) {
          setResponsibleSearchResultsCompat(response.data || []);
          return;
        }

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
        const filteredResults = (response.data || []).filter(
          (user) => !currentResponsibleIds.has(user.id)
        );

        setResponsibleSearchResultsCompat(filteredResults);
      } catch (error) {
        console.error('Failed to search users:', error);
        setResponsibleSearchResultsCompat([]);
      }
    } else {
      setResponsibleSearchResultsCompat([]);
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

    console.log('handleCellBlurByKey extracted:', { cellKey, issueId, columnDate });
    console.log('Available issues:', issues.map(i => ({ id: i.id, isTemporary: i.isTemporary, isNew: i.isNew })));

    await handleCellBlur(issueId, columnDate);
  };

  const handleCellBlur = async (issueId: string, columnDate: string | null) => {
    // Получаем текущее значение из textarea (это самый актуальный источник)
    const cellKey = `${issueId}-${columnDate}`;
    const textareaValue = textareaRefs.current[cellKey]?.value || '';

    // Находим issue
    const issue = issues.find((i) => i.id === issueId);
    if (!issue) return;

    // Проверяем, это сегодня или нет
    const isToday = columnDate === 'today' || columnDate === todayStr;

    let updateToSave = null;
    let dateToSendToBackend = columnDate;
    let updateDateInStore = null; // Дата, по которой искать обновление в store

    if (isToday) {
      // Пытаемся найти обновление либо по 'today' либо по реальной дате
      updateToSave = issue.updates.find((u) => u.date === 'today' || u.date === todayStr);

      // Если обновления нет, выходим
      if (!updateToSave) return;

      const isCommentEmpty = !textareaValue.trim();
      const hadOriginalContent = updateToSave.originalComment !== undefined;

      // Если комментарий пуст и это было новое обновление (не было originalComment) - удаляем и выходим
      if (isCommentEmpty && !hadOriginalContent) {
        setIssues(
          issues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.filter((u) => u !== updateToSave),
            };
          })
        );
        return;
      }

      // Если контент не изменился - выходим
      if (hadOriginalContent && textareaValue.trim() === updateToSave.originalComment.trim()) {
        return; // Контент не изменился, не отправляем на бэкенд
      }

      // Сохраняем реальную дату в переменную для последующего обновления store
      updateDateInStore = updateToSave.date; // Запоминаем текущую дату в store
      dateToSendToBackend = todayStr; // Для отправки на бэкенд используем реальную дату
    } else if (columnDate === 'last') {
      // Обработка колонки "Последний комментарий"
      // Когда пользователь редактирует последний комментарий, мы должны обновить его
      // но при сохранении использовать его оригинальную дату

      const lastComment = getPreviousComment(issue, todayStr);
      if (!lastComment) return; // Если нет последнего комментария, ничего не делаем

      // Проверяем, изменился ли текст
      const hasChanged = textareaValue.trim() !== lastComment.comment.trim();
      if (!hasChanged) return; // Не изменилось - ничего не делаем

      // Используем оригинальную дату последнего комментария для сохранения
      columnDate = lastComment.date;
      updateToSave = issue.updates.find((u) => u.date === columnDate);
      if (!updateToSave) return;

      dateToSendToBackend = columnDate;

    } else if (columnDate === null) {
      // Сохраняем новый issue если это новый вопрос
      const isNewIssue = issue.isTemporary === true;

      console.log('Question blur event:', {
        issueId,
        textareaValue: textareaValue.trim(),
        isNewIssue,
        projectId,
        issue,
      });

      if (textareaValue.trim() && isNewIssue && projectId) {
        // Это новый issue - сохраняем в базу
        try {
          // Генерируем due_date на сегодня
          const today = new Date();
          const dueDateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

          const response = await issueAPI.create({
            project_id: projectId,
            name: textareaValue.trim(),
            due_date: dueDateStr,
            insert_after_id: issue.parentIssueId, // Вставляем после родительского вопроса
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
          setIssues((prevIssues) => {
            const updatedIssues = prevIssues.map((i) => {
              if (i.id === issueId) {
                return { ...i, id: newIssueId, number: newIssueNumber, isTemporary: false, isNew: true };
              }
              return i;
            });

            return updatedIssues;
          });

          // Скрываем строку добавления после успешного создания
          setShowAddIssueRowCompat(false);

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
      } else if (!isNewIssue && textareaValue.trim()) {
        // Это существующий issue (но не новый созданный) - проверяем, был ли он изменен
        const cellKey = `${issueId}-null`;
        const originalQuestion = originalQuestionRefs.current[cellKey] || issue.question;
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
      } else if (issue.isNew && textareaValue.trim()) {
        // Это новосозданный issue - проверяем, был ли он отредактирован
        const cellKey = `${issueId}-null`;
        const originalQuestion = originalQuestionRefs.current[cellKey] || issue.question;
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
      updateToSave = issue.updates.find((u) => u.date === columnDate);

      // Если обновления нет, выходим
      if (!updateToSave) return;

      const isCommentEmpty = !textareaValue.trim();
      const hadOriginalContent = updateToSave.originalComment !== undefined;

      // Если комментарий пуст и это было новое обновление (не было originalComment) - удаляем и выходим
      if (isCommentEmpty && !hadOriginalContent) {
        setIssues(
          issues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.filter((u) => u !== updateToSave),
            };
          })
        );
        return;
      }

      // Если контент не изменился - выходим
      if (hadOriginalContent && textareaValue.trim() === updateToSave.originalComment.trim()) {
        return; // Контент не изменился, не отправляем на бэкенд
      }

      // Для не-сегодняшних дат отправляем дату как есть
      dateToSendToBackend = columnDate;
    }

    // Сохраняем на бэкенд
    try {
      // TODO: получить из auth вместо hardcoded UUID
      const authorId = localStorage.getItem('userId') || '1771003c-b89d-41ff-b613-206bb28d8f43';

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

      // Отправляем статус только если есть команда с слешом
      // Если нет команды, не отправляем статус (null)
      const statusToSend = hasCommand ? statusType : null;

      const response = await taskStatusAPI.create({
        issue_id: issueId,
        author_id: authorId,
        comment: commentToSend,
        status_type: statusToSend,
        date: dateToSendToBackend, // Отправляем дату на бэкенд
      });

      // Получаем обновленные данные из ответа бэкенда
      const savedStatus = response.data?.status;
      const finalComment = savedStatus?.comment || commentToSend;
      const finalStatusTypeFromBackend = savedStatus?.status_type || statusToSend;
      const finalId = savedStatus?.id; // Получаем ID обновления из ответа бэкенда
      const finalDate = savedStatus?.date || dateToSendToBackend; // Получаем дату из ответа бэкенда

      console.log('Saved status from backend:', { finalId, finalComment, finalStatusTypeFromBackend, finalDate });

      // После успешного сохранения, обновляем дату и originalComment в памяти
      if (isToday && updateDateInStore) {
        setIssues(
          issues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.map((u) =>
                u.date === updateDateInStore
                  ? { ...u, id: finalId, date: finalDate, comment: finalComment, originalComment: finalComment, statusType: finalStatusTypeFromBackend }
                  : u
              ),
            };
          })
        );
      } else {
        // Для остальных дат обновляем comment и originalComment
        setIssues(
          issues.map((i) => {
            if (i.id !== issueId) return i;
            return {
              ...i,
              updates: i.updates.map((u) =>
                u.date === columnDate
                  ? { ...u, id: finalId, date: finalDate, comment: finalComment, originalComment: finalComment, statusType: finalStatusTypeFromBackend }
                  : u
              ),
            };
          })
        );
      }

      // Обновляем значение в textarea на очищенный комментарий (без команды)
      const textarea = textareaRefs.current[cellKey];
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
        items={issues.map((i) => i.id)}
        strategy={verticalListSortingStrategy}
      >
        <div style={{ flex: 1, overflow: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', backgroundColor: '#fff', width: '100%' }}>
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
                {/* Колонка с кодом задачи */}
                {!hiddenColumns.has('code') && (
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
                      left: 0,
                      zIndex: 11,
                      fontSize: '12px',
                      borderTopLeftRadius: '8px',
                    }}
                  >
                    <span>№</span>
                  </div>
                )}

                {/* Колонка "Вопрос" */}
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
                    left: hiddenColumns.has('code') ? 0 : `${codeColumnWidth}px`,
                    zIndex: 11,
                    borderTopLeftRadius: hiddenColumns.has('code') ? '8px' : '0px',
                  }}
                >
                  <span>Вопрос {projectName && `${projectName}`}</span>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    {projectId && <ColumnVisibilityMenu projectId={projectId} columns={projectColumns} hiddenColumns={hiddenColumns} onToggleVisibility={handleToggleColumnVisibility} />}
                  </div>
                </div>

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
                  title={showAddIssueRowUI ? 'Скрыть строку добавления' : 'Добавить новый вопрос'}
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
            </div>

            {/* Строки с данными */}
            {[...issues].map((issue, issueIndex, sortedIssues) => (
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
                statusMenuCellKey={statusMenuCellKey}
                editingResponsibleCellKey={editingResponsibleCellKey}
                hoveredCellKey={hoveredCellKey}
                responsibleSearchInput={responsibleSearchInput}
                responsibleSearchResults={responsibleSearchResults}
                selectedResponsibleIndex={selectedResponsibleIndex}
                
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
                        issue.id === issueId ? { ...issue, due_date: dateStr } : issue
                      )
                    );
                    message.success('Срок обновлен');
                  } catch (error) {
                    console.error('Failed to update deadline:', error);
                    message.error('Ошибка при обновлении срока');
                  } finally {
                    setEditingDeadlineIdCompat(null);
                  }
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
                onRemoveResponsible={(issueId, date, responsibleId) => {
                  // Find the update for this issue and date to get the updateId
                  const issue = issues.find((i) => i.id === issueId);
                  if (!issue) return;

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
                  handleRemoveResponsible(issueId, updateId, responsibleId);
                }}
                onResponsibleSearchChange={handleResponsibleSearch}
                onResponsibleSearchSelect={(issueId, date, user) => {
                  // Find the update for this issue and date to get the updateId
                  const issue = issues.find((i) => i.id === issueId);
                  if (!issue) return;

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
                  handleSetResponsible(issueId, updateId, user.id, user.name, user.account);
                }}
                onResponsibleEditingChange={(cellKey) => {
                  setEditingResponsibleCellKeyCompat(cellKey);
                  // Clear search results when closing the search field
                  if (!cellKey) {
                    setResponsibleSearchInputCompat('');
                    setResponsibleSearchResultsCompat([]);
                  }
                }}
                onStatusMenuOpen={setStatusMenuCellKeyCompat}
                onEditingCellChange={setEditingCellKeyCompat}
                onEditingDeadlineIdChange={setEditingDeadlineIdCompat}
                onHoverCellChange={setHoveredCellKeyCompat}
                onAddNewIssue={(parentIssueId, newIssue) => {
                  // Handle adding new issue if needed
                }}
                onMouseEnter={() => setHoverTableHeaderCompat(true)}
                onMouseLeave={() => setHoverTableHeaderCompat(false)}
                onDragListenersChange={(listeners, attributes) => setDragListener(issue.id, listeners, attributes)}
                getColumnWidth={getColumnWidth}
              />
            ))}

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
      </SortableContext>
    </DndContext>
  );
};

export default IssueTableContainer;
