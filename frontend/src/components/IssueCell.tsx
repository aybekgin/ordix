import React, { useMemo } from 'react';
import { Button, Input } from 'antd';
import { UserAddOutlined } from '@ant-design/icons';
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
import { findUpdateByColumn } from '../utils/updateLogic';
import type { Issue, StatusType } from '../types';

/**
 * Интерфейс для пропсов компонента IssueCell
 */
interface IssueCellProps {
  issue: Issue;
  headerDate: string | null;
  headerLabel: string;
  isLastColumn: boolean;
  todayStr: string;
  columnWidth: number | undefined;
  isQuestionEmpty: boolean;
  isEditing: boolean;
  hoveredCellKey: string | null;
  textareaRefs: React.MutableRefObject<Record<string, HTMLTextAreaElement | null>>;
  statusMenuCellKey: string | null;
  editingResponsibleCellKey: string | null;
  responsibleSearchInput: string;
  responsibleSearchResults: any[];
  selectedResponsibleIndex: number;

  // Handlers
  onCellChange: (value: string) => void;
  onCellBlur: () => void;
  onPaste: (e: React.ClipboardEvent<HTMLTextAreaElement>) => void;
  onStatusChange: (status: string) => void;
  onSetResponsible: (user: any) => Promise<void>;
  onRemoveResponsible: (responsibleId: string) => void;
  onResponsibleSearchChange: (query: string) => void;
  onResponsibleEditingChange: (isEditing: boolean) => void;
  onStatusMenuOpen: (isOpen: boolean) => void;
  onHoverChange: (isHovering: boolean) => void;
  onEditingChange: () => void;
}

/**
 * Компонент IssueCell - представляет одну ячейку в таблице
 *
 * Отвечает за:
 * - Рендеринг содержимого ячейки (текст или textarea при редактировании)
 * - Отображение статусов и ответственных
 * - Управление редактированием текста
 * - Меню выбора статуса
 * - Добавление/удаление ответственных
 *
 * @param props - пропсы компонента
 */
export const IssueCell: React.FC<IssueCellProps> = ({
  issue,
  headerDate,
  headerLabel,
  isLastColumn,
  todayStr,
  columnWidth,
  isQuestionEmpty,
  isEditing,
  hoveredCellKey,
  textareaRefs,
  statusMenuCellKey,
  editingResponsibleCellKey,
  responsibleSearchInput,
  responsibleSearchResults,
  selectedResponsibleIndex,
  onCellChange,
  onCellBlur,
  onPaste,
  onStatusChange,
  onSetResponsible,
  onRemoveResponsible,
  onResponsibleSearchChange,
  onResponsibleEditingChange,
  onStatusMenuOpen,
  onHoverChange,
  onEditingChange,
}) => {
  const cellKey = useMemo(() => `${issue.id}-${headerDate}`, [issue.id, headerDate]);
  const cellValue = useMemo(() => getCellTextUtil(issue, headerDate, todayStr, textareaRefs.current), [issue, headerDate, todayStr, textareaRefs]);
  const highlight = useMemo(() => getCellHighlightUtil(issue, headerDate, todayStr), [issue, headerDate, todayStr]);
  const statusType = useMemo(() => getCellStatusTypeUtil(issue, headerDate, todayStr), [issue, headerDate, todayStr]);
  const responsibles = useMemo(() => getCellResponsiblesUtil(issue, headerDate, todayStr), [issue, headerDate, todayStr]);
  const lastCommentDate = useMemo(() => headerDate === 'last' ? getPreviousComment(issue, todayStr)?.date : null, [headerDate, issue, todayStr]);
  const statusInfo = useMemo(() => getStatusInfo(statusType), [statusType]);
  const update = useMemo(() => findUpdateByColumn(issue, headerDate, todayStr), [issue, headerDate, todayStr]);
  const updateId = useMemo(() => update?.id, [update]);
  const textareaElement = useMemo(() => textareaRefs.current[cellKey], [textareaRefs, cellKey]);

  // Debug logs
  React.useEffect(() => {
    if (headerDate === 'last') {
      console.log('🎯🎯🎯 IssueCell LAST column render:', {
        cellKey,
        headerDate,
        editingResponsibleCellKey,
        isEditingThis: editingResponsibleCellKey === cellKey,
        responsibleSearchInput,
        responsibleSearchResultsCount: responsibleSearchResults.length,
      });
    }
  }, [headerDate, editingResponsibleCellKey, cellKey, responsibleSearchInput, responsibleSearchResults]);

  // Log when clicking add responsible button
  console.log('🔵 IssueCell render:', { headerDate, headerLabel, cellKey });

  /**
   * Единая функция расфокуса textarea и ячейки
   * Вызывается как при нажатии Escape, так и при обычном blur события
   * При вызове из onBlur не нужно вызывать textarea.blur() снова (т.к. blur уже произошел)
   * При вызове из Escape нужно сначала вызвать textarea.blur()
   * @param fromBlurEvent - true если функция вызвана из обработчика onBlur
   */
  const handleTextareaBlur = (fromBlurEvent: boolean = false) => {
    const textarea = textareaRefs.current[cellKey];
    if (textarea && !fromBlurEvent) {
      // Убираем фокус с textarea только если вызвано не из blur события
      textarea.blur();
    }
    // Закрываем меню статусов
    onStatusMenuOpen(false);
    // Затем вызываем обработчик расфокуса ячейки (сохранение данных и т.д.)
    onCellBlur();
  };

  const cellStyle: React.CSSProperties = {
    ...(columnWidth !== undefined
      ? { width: `${columnWidth}px`, flexShrink: 0 }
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
    position: 'relative',
  };

  return (
    <div
      key={cellKey}
      style={cellStyle}
      onClick={(e) => {
        if (!isQuestionEmpty) {
          onEditingChange();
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
        onHoverChange(true);
      }}
      onMouseLeave={() => {
        onHoverChange(false);
      }}
    >
      <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '4px', position: 'relative' }}>
        {/* Показываем текст когда не редактируем и есть содержимое */}
        {!isEditing && cellValue.trim() && (
          <div style={{
            padding: '8px',
            fontSize: '16px',
            lineHeight: '1.5',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            cursor: 'text',
          }}>
            {cellValue}
            {headerDate !== 'today' && (
              <span style={{ color: '#999', fontSize: '12px', marginLeft: '4px' }}>
                ({headerDate === 'last' ? lastCommentDate : headerDate})
              </span>
            )}
          </div>
        )}

        {/* Показываем плейсхолдер когда пусто и не редактируем */}
        {!isEditing && !cellValue.trim() && (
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
        {isEditing && (
          <Input.TextArea
            disabled={isQuestionEmpty}
            ref={(el) => {
              if (el) textareaRefs.current[cellKey] = el?.resizableTextArea?.textArea || null;
            }}
            value={cellValue}
            onChange={(e) => {
              onCellChange(e.target.value);

              // Show autocomplete if typing a slash command
              const commandSuggestion = getCommandSuggestions(e.target.value, e.target.selectionStart);
              if (commandSuggestion !== null) {
                // TODO: show autocomplete
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                // Вызываем единую функцию расфокуса, которая обработает и textarea, и ячейку
                handleTextareaBlur(false);
              }
            }}
            onPaste={onPaste}
            onBlur={() => handleTextareaBlur(true)}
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
              // Проверяем флаг, установленный в onMouseDown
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
          {/* Кружок со статусом в начале */}
          {statusType && (
            <div data-status-menu="true">
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusMenuOpen(statusMenuCellKey === cellKey);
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
                  opacity: statusType === 'BACKLOG' ? (hoveredCellKey === cellKey ? 1 : 0.15) : 1,
                  transition: 'opacity 0.2s ease',
                }}
                title={statusInfo.label}
                data-status-menu="true"
              >
                {statusInfo.icon && <statusInfo.icon style={{ fontSize: '10px', color: statusInfo.iconColor }} />}
              </div>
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
                  onRemoveResponsible(responsible.id);
                }}
                style={{ padding: '0 4px', minWidth: 'auto', height: 'auto', color: '#999' }}
              >
                ✕
              </Button>
            </div>
          ))}

          {/* Поле поиска или кнопка добавления */}
          {editingResponsibleCellKey === cellKey ? (
            <div style={{ position: 'relative', width: '200px', flexShrink: 0 }}>
              <Input
                autoFocus
                placeholder="Поиск..."
                value={responsibleSearchInput}
                onChange={(e) => {
                  onResponsibleSearchChange(e.target.value);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    if (selectedResponsibleIndex >= 0 && selectedResponsibleIndex < responsibleSearchResults.length) {
                      const user = responsibleSearchResults[selectedResponsibleIndex];
                      onSetResponsible(user);
                    }
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    onResponsibleEditingChange(false);
                  }
                }}
                onBlur={() => setTimeout(() => {
                  onResponsibleEditingChange(false);
                }, 200)}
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

              {responsibleSearchResults.length > 0 && (() => {
                console.log('🎯 IssueCell: Rendering dropdown with', responsibleSearchResults.length, 'results');
                return (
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
                      pointerEvents: 'auto',
                    }}
                    onClick={() => console.log('🎯 Dropdown clicked')}
                    onMouseDown={() => console.log('🎯 Dropdown mousedown')}
                  >
                    {responsibleSearchResults.map((user: any, idx: number) => {
                      console.log('🎯 IssueCell: Rendering user', idx, user.name);
                      return (
                        <div
                          key={user.id}
                          onMouseDown={(e) => {
                            console.log('🎯 IssueCell: mousedown on user:', user);
                            e.preventDefault();
                            e.stopPropagation();
                            console.log('🎯 IssueCell: calling onSetResponsible');
                            onSetResponsible(user);
                          }}
                          onClick={(e) => {
                            console.log('🎯 IssueCell: onClick on user:', user);
                            e.preventDefault();
                            e.stopPropagation();
                            onSetResponsible(user);
                          }}
                          style={{
                            padding: '8px 12px',
                            cursor: 'pointer',
                            backgroundColor: '#fff',
                            pointerEvents: 'auto',
                          }}
                          onMouseEnter={(e) => {
                            console.log('🎯 Mouse enter on:', user.name);
                            e.currentTarget.style.backgroundColor = '#f5f5f5';
                          }}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#fff')}
                        >
                          {user.name}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          ) : (
            <Button
              type="text"
              size="small"
              icon={<UserAddOutlined />}
              onClick={(e) => {
                e.stopPropagation();
                onResponsibleEditingChange(true);
              }}
              style={{ padding: '4px 8px', minWidth: 'auto', height: 'auto', color: '#1890ff' }}
              title="Добавить ответственного"
            />
          )}
        </div>
      </div>

      {/* Меню выбора статуса - горизонтальное, позиционируется относительно ячейки */}
      {/* Показываем меню только если есть текст в ячейке */}
      {statusMenuCellKey === cellKey && cellValue.trim() && (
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
        >
          {(['BACKLOG', 'PROGRESS', 'FROZEN', 'REVIEW', 'TEST', 'DONE', 'CLOSED'] as const).map((st) => {
            const stInfo = getStatusInfo(st as StatusType);
            const StIcon = stInfo.icon;
            return (
              <div
                key={st}
                onClick={(e) => {
                  e.stopPropagation();
                  onStatusChange(st);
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
      )}
    </div>
  );
};

export default IssueCell;
