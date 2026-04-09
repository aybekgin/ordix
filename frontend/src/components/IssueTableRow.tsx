import React, { useMemo, useRef } from 'react';
import dayjs from 'dayjs';
import { Button, Input, DatePicker } from 'antd';
import { SearchOutlined, CalendarOutlined, UserAddOutlined, PlusOutlined } from '@ant-design/icons';
import DraggableIssueRow from './DraggableIssueRow';
import CommandAutocomplete from './CommandAutocomplete';
import {
  getCellText as getCellTextUtil,
  getCellHighlight as getCellHighlightUtil,
  getCellStatusType as getCellStatusTypeUtil,
  getCellResponsibles as getCellResponsiblesUtil,
  getPreviousComment,
  getStatusColor,
  getStatusBorderColor,
  getStatusInfo,
} from '../utils/cellRenderers';
import { getCommandSuggestions } from '../utils/commandParser';
import { findUpdateByColumn, getPreviousCommentByDate } from '../utils/updateLogic';
import type { Issue, ProjectColumn, StatusType } from '../types';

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
  statusMenuCellKey: string | null;
  editingResponsibleCellKey: string | null;
  hoveredCellKey: string | null;
  responsibleSearchInput: string;
  responsibleSearchResults: any[];
  selectedResponsibleIndex: number;

  // Refs
  textareaRefs: React.MutableRefObject<Record<string, HTMLTextAreaElement | null>>;
  dragListeners: Record<string, any>;

  // Handlers
  onCellChange: (issueId: string, date: string | null, value: string) => void;
  onCellBlur: (cellKey: string) => void;
  onPaste: (e: React.ClipboardEvent<HTMLTextAreaElement>, issueId: string, date: string | null) => void;
  onQuestionChange: (issueId: string, value: string) => void;
  onDeadlineChange: (issueId: string, dateStr: string) => void;
  onStatusChange: (issueId: string, updateId: string | undefined, statusType: StatusType | null) => Promise<void>;
  onSetResponsible: (issueId: string, date: string | null, responsible: any) => Promise<void>;
  onRemoveResponsible: (issueId: string, date: string | null, responsibleId: string) => void;
  onResponsibleSearchChange: (query: string, issueId: string, cellDate: string | null) => void;
  onResponsibleSearchSelect: (issueId: string, date: string | null, user: any) => void;
  onResponsibleEditingChange: (cellKey: string | null) => void;
  onStatusMenuOpen: (cellKey: string | null) => void;
  onEditingCellChange: (cellKey: string | null) => void;
  onEditingDeadlineIdChange: (issueId: string | null) => void;
  onHoverCellChange: (cellKey: string | null) => void;
  onAddNewIssue: (parentIssueId: string, newIssue: Issue) => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
  onDragListenersChange: (listeners: any, attributes: any) => void;
  getColumnWidth: (date: string | null) => number | undefined;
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
  statusMenuCellKey,
  editingResponsibleCellKey,
  hoveredCellKey,
  responsibleSearchInput,
  responsibleSearchResults,
  selectedResponsibleIndex,
  textareaRefs,
  dragListeners,
  onCellChange,
  onCellBlur,
  onPaste,
  onQuestionChange,
  onDeadlineChange,
  onStatusChange,
  onSetResponsible,
  onRemoveResponsible,
  onResponsibleSearchChange,
  onResponsibleSearchSelect,
  onResponsibleEditingChange,
  onStatusMenuOpen,
  onEditingCellChange,
  onEditingDeadlineIdChange,
  onHoverCellChange,
  onAddNewIssue,
  onMouseEnter,
  onMouseLeave,
  onDragListenersChange,
  getColumnWidth,
}) => {
  // Track blur timeout to prevent it from interfering with opening new cells
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Track hover state for plus button
  const [hoveredPlusButton, setHoveredPlusButton] = React.useState(false);

  const lastStatusType = useMemo(() => {
    // Get the last comment's status type from the issue
    if (issue.updates.length === 0) return undefined;
    const lastUpdate = issue.updates[issue.updates.length - 1];
    return lastUpdate?.statusType;
  }, [issue]);
  const issueBorderColor = useMemo(() => getStatusBorderColor(lastStatusType), [lastStatusType]);
  const isLastIssue = useMemo(() => issueIndex === sortedIssues.length - 1, [issueIndex, sortedIssues.length]);
  const nextIssueIsSubtask = useMemo(() => !isLastIssue && sortedIssues[issueIndex + 1].parent_id, [isLastIssue, issueIndex, sortedIssues]);
  const isFirstRow = useMemo(() => issueIndex === 0, [issueIndex]);

  return (
    <DraggableIssueRow
      issueId={issue.id}
      isFirstRow={isFirstRow}
      isLastIssue={isLastIssue}
      nextIssueIsSubtask={nextIssueIsSubtask}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onDragListenersChange={onDragListenersChange}
    >
      {/* Дополнительная ячейка для подзадач */}
      {issue.parent_id && (
        <div
          style={{
            width: '30px',
            borderRight: '1px solid #d9d9d9',
            borderLeft: 'none',
            borderTop: 'none',
            borderBottom: 'none',
            backgroundColor: '#fff',
            flexShrink: 0,
            position: 'sticky',
            left: 0,
            zIndex: 9,
          }}
        />
      )}

      {/* Столбец с кодом задачи */}
      {!hiddenColumns.has('code') && (
        <div
          style={{
            width: `${codeColumnWidth}px`,
            borderRight: '1px solid #d9d9d9',
            borderTop: issue.parent_id ? '1px solid #d9d9d9' : 'none',
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'center',
            padding: '8px',
            paddingTop: '16px',
            flexShrink: 0,
            backgroundColor: '#fff',
            position: 'sticky',
            left: issue.parent_id ? '30px' : 0,
            zIndex: 9,
            fontSize: '16px',
            fontWeight: '400',
            color: '#000',
            textAlign: 'center',
            cursor: 'grab',
          }}
          {...(dragListeners[issue.id]?.listeners || {})}
          {...(dragListeners[issue.id]?.attributes || {})}
        >
          {projectCode && issue.number ? `${projectCode}-${issue.number}` : ''}
        </div>
      )}

      {/* Столбец "Вопрос" */}
      <div
        style={{
          ...(hiddenColumns.has('last') && hiddenColumns.has('today')
            ? { flex: 1, minWidth: 0 }
            : {
                width: issue.parent_id ? `${questionColumnWidth - 30}px` : `${questionColumnWidth}px`,
                flexShrink: 0,
              }
          ),
          borderRight: '1px solid #d9d9d9',
          borderTop: issue.parent_id ? '1px solid #d9d9d9' : 'none',
          display: 'flex',
          alignItems: 'flex-start',
          padding: '8px',
          backgroundColor: '#fff',
          cursor: 'text',
          borderLeft: !issue.parent_id ? 'none' : 'none',
          position: 'sticky',
          left: hiddenColumns.has('code')
            ? (issue.parent_id ? '30px' : 0)
            : (issue.parent_id ? `${codeColumnWidth + 30}px` : `${codeColumnWidth}px`),
          zIndex: 9,
        }}
        onClick={(e) => {
          const cellKey = `${issue.id}-null`;
          onEditingCellChange(cellKey);
          setTimeout(() => {
            const textarea = textareaRefs.current[cellKey];
            if (textarea) {
              textarea.focus();
              textarea.selectionStart = textarea.value.length;
              textarea.selectionEnd = textarea.value.length;
            }
          }, 0);
        }}
      >
        <div style={{ display: 'flex', width: '100%', gap: '8px', alignItems: 'flex-start' }}>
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
              placeholder="Добавить вопрос"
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
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.currentTarget.blur();
                }
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const currentValue = e.currentTarget.value.trim();

                  if (currentValue) {
                    const newEmptyIssue = {
                      id: Math.random().toString(36).substr(2, 9),
                      question: '',
                      updates: [],
                      isTemporary: true,
                      parentIssueId: issue.id,
                    };

                    onAddNewIssue(issue.id, newEmptyIssue);
                  } else {
                    e.currentTarget.blur();
                  }
                }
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
              onFocus={(e) => {
                e.target.style.outline = 'none';
                e.target.style.boxShadow = 'none';
                setTimeout(() => {
                  e.target.selectionStart = e.target.value.length;
                  e.target.selectionEnd = e.target.value.length;
                }, 0);
              }}
              onBlur={(e) => {
                let issueId = issue.id;
                if ((e.target as any).__issueId) {
                  issueId = (e.target as any).__issueId;
                }
                const cellKey = `${issueId}-null`;
                onCellBlur(cellKey);
              }}
            />
          </div>
        </div>
        <Button
          type="text"
          icon={<SearchOutlined />}
          onClick={() => {
            // TODO: open issue details panel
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
      </div>

      {/* Столбцы дат */}
      {columnHeaders.slice(1).map((header, index, visibleHeaders) => {
        const isLastColumn = index === visibleHeaders.length - 1;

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
        const isQuestionEmpty = !issue.question.trim();

        // Для колонки "Последний комментарий" получаем дату последнего комментария
        const lastCommentDate = header.date === 'last' ? getPreviousComment(issue, todayStr)?.date : null;
        const textareaElement = textareaRefs.current[`${issue.id}-${header.date}`];
        const isFocused = document.activeElement === textareaElement;

        // Special rendering for deadline column
        if (header.date === 'deadline') {
          const dueDateStr = issue.due_date;
          const dueDate = dueDateStr ? dayjs(dueDateStr) : null;

          return (
            <div
              key={`${issue.id}-deadline`}
              style={{
                width: `${getColumnWidth('deadline')}px`,
                flexShrink: 0,
                borderRight: isLastColumn ? 'none' : '1px solid #d9d9d9',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px',
                backgroundColor: '#fff',
                cursor: isQuestionEmpty ? 'not-allowed' : 'pointer',
                opacity: isQuestionEmpty ? 0.5 : 1,
                minHeight: '40px',
                position: 'relative',
              }}
              onClick={() => {
                if (!isQuestionEmpty) {
                  onEditingDeadlineIdChange(issue.id);
                }
              }}
            >
              {editingDeadlineId === issue.id ? (
                <DatePicker
                  autoFocus
                  open
                  value={dueDate}
                  onChange={async (date) => {
                    if (date) {
                      const dateStr = date.format('YYYY-MM-DD');
                      onDeadlineChange(issue.id, dateStr);
                    }
                  }}
                  onOpenChange={(open) => {
                    if (!open) {
                      onEditingDeadlineIdChange(null);
                    }
                  }}
                  format="DD.MM.YYYY"
                  style={{
                    position: 'absolute',
                    zIndex: 1000,
                    border: 'none',
                    outline: 'none',
                    boxShadow: 'none',
                    padding: '0',
                    margin: '0',
                  }}
                />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  {dueDate ? (
                    <span style={{ fontSize: '14px' }}>{dueDate.format('DD.MM.YY')}</span>
                  ) : (
                    <CalendarOutlined style={{ fontSize: '18px', color: '#999' }} />
                  )}
                </div>
              )}
            </div>
          );
        }

        return (
          <div
            key={`${issue.id}-${header.label}`}
            style={{
              ...(getColumnWidth(header.date) !== undefined
                ? { width: `${getColumnWidth(header.date)}px`, flexShrink: 0 }
                : { flex: 1, minWidth: 0 }
              ),
              borderRight: isLastColumn ? 'none' : '1px solid #d9d9d9',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              padding: '8px',
              backgroundColor: isQuestionEmpty ? '#f5f5f5' : (highlight === 'yellow' ? '#fffbe6' : '#fff'),
              cursor: isQuestionEmpty ? 'not-allowed' : 'text',
              borderLeft: 'none',
              opacity: isQuestionEmpty ? 0.5 : 1,
            }}
            onClick={(e) => {
              if (!isQuestionEmpty) {
                const cellKey = `${issue.id}-${header.date}`;
                onEditingCellChange(cellKey);
                setTimeout(() => {
                  const textarea = textareaRefs.current[cellKey];
                  if (textarea) {
                    textarea.focus();
                    textarea.selectionStart = textarea.value.length;
                    textarea.selectionEnd = textarea.value.length;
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
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '4px', position: 'relative', zIndex: 1 }}>
              {/* Показываем текст когда не редактируем и есть содержимое */}
              {editingCellKey !== `${issue.id}-${header.date}` && cellValue.trim() && (
                <div style={{
                  padding: '8px',
                  fontSize: '16px',
                  lineHeight: '1.5',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  cursor: 'text',
                }}>
                  {cellValue}
                  {header.date !== 'today' && (
                    <span style={{ color: '#999', fontSize: '12px', marginLeft: '4px' }}>
                      ({header.date === 'last' ? lastCommentDate : header.date})
                    </span>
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
                  disabled={isQuestionEmpty}
                  ref={(el) => {
                    if (el) textareaRefs.current[`${issue.id}-${header.date}`] = el?.resizableTextArea?.textArea || null;
                  }}
                  value={cellValue}
                  onChange={(e) => {
                    onCellChange(issue.id, header.date, e.target.value);

                    // Show autocomplete if typing a slash command
                    const cellKey = `${issue.id}-${header.date}`;
                    const commandSuggestion = getCommandSuggestions(e.target.value, e.target.selectionStart);
                    if (commandSuggestion !== null) {
                      // TODO: show autocomplete
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      const cellKey = `${issue.id}-${header.date}`;
                      const textarea = textareaRefs.current[cellKey];
                      if (textarea) {
                        textarea.blur();
                      }
                    }
                  }}
                  onPaste={(e) => {
                    onPaste(e, issue.id, header.date);
                  }}
                  onBlur={() => {
                    const cellKey = `${issue.id}-${header.date}`;
                    onCellBlur(cellKey);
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
                  onFocus={(e) => {
                    e.target.style.outline = 'none';
                    e.target.style.boxShadow = 'none';
                    setTimeout(() => {
                      e.target.selectionStart = e.target.value.length;
                      e.target.selectionEnd = e.target.value.length;
                    }, 0);
                  }}
                />
              )}

              {/* Ответственные и статус - показываются всегда */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', paddingLeft: '8px', marginTop: '4px', flexWrap: 'wrap', width: '100%' }}>
                {(() => {
                  const responsibles = getCellResponsiblesUtil(issue, header.date, todayStr);
                  const cellKey = `${issue.id}-${header.date}`;
                  const isEditingResponsible = editingResponsibleCellKey === cellKey;
                  const statusType = getCellStatusTypeUtil(issue, header.date, todayStr);
                  const statusInfo = getStatusInfo(statusType);
                  const IconComponent = statusInfo.icon;

                  // Get the correct update for this cell
                  let update = null;
                  if (header.date === 'last') {
                    // For 'last' column, get the previous comment
                    update = getPreviousCommentByDate(issue, todayStr);
                  } else {
                    update = findUpdateByColumn(issue, header.date, todayStr);
                  }
                  const updateId = update?.id;

                  return (
                    <>
                      {/* Кружок со статусом в начале */}
                      {statusType && (
                        <div style={{ position: 'relative' }} data-status-menu="true">
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              onStatusMenuOpen(statusMenuCellKey === cellKey ? null : cellKey);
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
                              cursor: 'pointer',
                              opacity: statusType === 'NORMAL' ? (hoveredCellKey === cellKey ? 1 : 0.15) : 1,
                              transition: 'opacity 0.2s ease',
                            }}
                            title={statusInfo.label}
                            data-status-menu="true"
                          >
                            <IconComponent style={{ fontSize: '10px', color: statusInfo.iconColor }} />
                          </div>

                          {/* Меню выбора статуса */}
                          {statusMenuCellKey === cellKey && (
                            <div
                              data-status-menu="true"
                              style={{
                                position: 'absolute',
                                top: '25px',
                                left: 0,
                                backgroundColor: '#fff',
                                border: '1px solid #d9d9d9',
                                borderRadius: '4px',
                                zIndex: 1000,
                                boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
                                minWidth: '150px',
                                maxHeight: '400px',
                                overflowY: 'auto',
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {(['NORMAL', 'IMPROVEMENT', 'DECLINE', 'CLOSED', 'FROZEN', 'DONE', 'REVIEW', 'TEST', 'PROGRESS', 'BACKLOG'] as const).map((st) => {
                                const stInfo = getStatusInfo(st as StatusType);
                                const StIcon = stInfo.icon;
                                return (
                                  <div
                                    key={st}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onStatusChange(issue.id, updateId, st as StatusType);
                                      onStatusMenuOpen(null);
                                    }}
                                    style={{
                                      padding: '8px 12px',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      borderBottom: '1px solid #f0f0f0',
                                      backgroundColor: statusType === st ? '#e6f7ff' : '#fff',
                                    }}
                                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f5f5f5')}
                                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = statusType === st ? '#e6f7ff' : '#fff')}
                                  >
                                    <div
                                      style={{
                                        width: '16px',
                                        height: '16px',
                                        borderRadius: '50%',
                                        backgroundColor: stInfo.bgColor,
                                        border: `2px solid ${stInfo.borderColor}`,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                      }}
                                    >
                                      <StIcon style={{ fontSize: '8px', color: stInfo.iconColor }} />
                                    </div>
                                    <span style={{ fontSize: '12px', whiteSpace: 'nowrap' }}>{stInfo.label}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Показываем выбранных ответственных */}
                      {responsibles.map((responsible) => (
                        <div key={responsible.id} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <span style={{ fontSize: '12px', color: '#666', whiteSpace: 'nowrap' }}>{responsible.name}</span>
                          <Button
                            type="text"
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveResponsible(issue.id, header.date, responsible.id);
                            }}
                            style={{ padding: '0 4px', minWidth: 'auto', height: 'auto', color: '#999' }}
                          >
                            ✕
                          </Button>
                        </div>
                      ))}

                      {/* Поле поиска или кнопка добавления */}
                      {isEditingResponsible ? (
                        <div style={{ position: 'relative', width: '200px', flexShrink: 0 }}>
                          <Input
                            autoFocus
                            placeholder="Поиск..."
                            value={responsibleSearchInput}
                            onChange={(e) => {
                              onResponsibleSearchChange(e.target.value, issue.id, header.date);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                // TODO: handle arrow down
                              } else if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                // TODO: handle arrow up
                              } else if (e.key === 'Enter') {
                                e.preventDefault();
                                if (selectedResponsibleIndex >= 0 && selectedResponsibleIndex < responsibleSearchResults.length) {
                                  const user = responsibleSearchResults[selectedResponsibleIndex];
                                  onResponsibleSearchSelect(issue.id, header.date, user);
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
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onResponsibleSearchSelect(issue.id, header.date, user);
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
                            title="Добавить ответственного"
                          />

                          {/* Plus icon for 'today' column only */}
                          {header.date === 'today' && (
                            <div
                              style={{ position: 'absolute', top: '50%', right: '-25px', transform: 'translateY(-50%)' }}
                              onMouseEnter={() => setHoveredPlusButton(true)}
                              onMouseLeave={() => setHoveredPlusButton(false)}
                            >
                              <Button
                                type="text"
                                size="large"
                                icon={<PlusOutlined />}
                                disabled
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
                                  cursor: 'default',
                                }}
                              />
                            </div>
                          )}
                        </>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        );
      })}
    </DraggableIssueRow>
  );
};

export default IssueTableRow;
