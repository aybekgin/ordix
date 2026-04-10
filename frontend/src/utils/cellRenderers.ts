/**
 * Cell Rendering Utilities
 * Extracted from ProjectDetailsPage for better reusability and testability
 */

import { ArrowUpOutlined, ArrowDownOutlined, CheckOutlined, PauseOutlined, RightOutlined } from '@ant-design/icons';
import type { Issue, DailyUpdate, StatusType } from '../types';
import { formatDateForDisplay, formatISODateTimeForDisplay } from './dateUtils';
import { getLastItem, getSecondLastItem, getComparableDate, isTodayDate } from './dateHelpers';

/**
 * Получить комментарий по его ID
 * Это основной способ поиска комментариев (вместо поиска по дате)
 */
export const getUpdateById = (
  issue: Issue,
  updateId: string | undefined
): DailyUpdate | undefined => {
  if (!updateId) return undefined;
  return issue.updates.find((u) => u.id === updateId);
};

/**
 * Получить последний (самый свежий) комментарий для колонки "Сегодня"
 * или комментарий по конкретной дате
 */
export const getUpdateForColumn = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): DailyUpdate | undefined => {
  if (columnDate === null) return undefined;

  // Для колонки "Сегодня" (columnDate = 'today') берем ПОСЛЕДНИЙ 'today' комментарий
  if (columnDate === 'today' || columnDate === todayStr) {
    const todayUpdates = issue.updates.filter((u) => u.date === 'today' || u.date.startsWith(todayStr));
    return getLastItem(todayUpdates);
  }

  // Для остальных дат ищем совпадение по дате (дата может содержать время)
  return issue.updates.find((u) => u.date === columnDate || u.date.startsWith(columnDate));
};

/**
 * Получить комментарий для колонки "Предыдущие комментарии"
 *
 * Логика приоритета:
 * 1. Если есть 2+ 'today' комментариев → вернуть ПРЕДПОСЛЕДНИЙ из них
 * 2. Если есть старые комментарии (не сегодня) → вернуть ПОСЛЕДНИЙ из них
 * 3. Если ничего нет → вернуть null
 */
export const getPreviousComment = (issue: Issue, todayStr: string): DailyUpdate | null => {
  if (issue.updates.length === 0) return null;

  // Разделяем комментарии на сегодняшние и старые
  // Сегодняшние - это те, что помечены 'today' или начинаются с todayStr (с учетом времени)
  const todayComments = issue.updates.filter((u) => u.date === 'today' || u.date.startsWith(todayStr));

  const oldComments = issue.updates.filter((u) => {
    return u.date !== 'today' && !u.date.startsWith(todayStr);
  });

  // Приоритет 1: если есть 2+ 'today' комментариев, показываем предпоследний
  if (todayComments.length >= 2) {
    return getSecondLastItem(todayComments) || null;
  }

  // Приоритет 2: если есть старые комментарии, показываем последний из них
  if (oldComments.length > 0) {
    return getLastItem(oldComments) || null;
  }

  // Приоритет 3: ничего нет
  return null;
};

/**
 * Получить текст комментария для ячейки по ID обновления
 * Используется когда мы знаем конкретный ID комментария
 */
export const getCellTextById = (
  issue: Issue,
  updateId: string | undefined,
  textareaRefs: Record<string, HTMLTextAreaElement | null>,
  cellKey: string
): string => {
  // Сначала проверяем textarea (текущее редактирование)
  const textareaElement = textareaRefs[cellKey];
  if (textareaElement) {
    return textareaElement.value || '';
  }

  // Берем из состояния по ID
  const update = getUpdateById(issue, updateId);
  return update?.comment || '';
};

/**
 * Получить текст комментария для ячейки
 *
 * Приоритет источников:
 * 1. Для колонки 'last' (Предыдущие) - берем из getPreviousComment (всегда актуально)
 * 2. Для остальных - сначала проверяем textarea ref (текущее редактирование)
 * 3. Иначе - берем из состояния (инициализация)
 */
export const getCellText = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string,
  textareaRefs: Record<string, HTMLTextAreaElement | null>
): string => {
  if (columnDate === null) return '';

  // Для колонки "Предыдущие комментарии" (columnDate = 'last')
  // Всегда берем из getPreviousComment чтобы избежать показа неправильного комментария
  if (columnDate === 'last') {
    const previousComment = getPreviousComment(issue, todayStr);
    return previousComment?.comment || '';
  }

  // Для остальных колонок: сначала проверяем текущее содержимое textarea
  // (это важно для мгновенного отображения при редактировании)
  const cellKey = `${issue.id}-${columnDate}`;
  const textareaElement = textareaRefs[cellKey];
  if (textareaElement) {
    return textareaElement.value || '';
  }

  // Если textarea не редактируется, берем из состояния
  const update = getUpdateForColumn(issue, columnDate, todayStr);
  return update?.comment || '';
};

/**
 * Получить цвет фона ячейки (highlight)
 * Для 'last' берем из предыдущего комментария, для остальных - из update
 */
export const getCellHighlight = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): string | undefined => {
  if (columnDate === null) return undefined;

  const update = columnDate === 'last'
    ? getPreviousComment(issue, todayStr)
    : getUpdateForColumn(issue, columnDate, todayStr);

  return update?.highlight;
};

/**
 * Получить тип статуса ячейки
 * Для 'last' берем из предыдущего комментария, для остальных - из update
 */
export const getCellStatusType = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): StatusType | null | undefined => {
  if (columnDate === null) return undefined;

  const update = columnDate === 'last'
    ? getPreviousComment(issue, todayStr)
    : getUpdateForColumn(issue, columnDate, todayStr);

  return update?.statusType;
};

/**
 * Получить список ответственных за ячейку
 * Для 'last' берем из предыдущего комментария, для остальных - из update
 */
export const getCellResponsibles = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): { id: string; name: string; account: string }[] => {
  if (columnDate === null) return [];

  const update = columnDate === 'last'
    ? getPreviousComment(issue, todayStr)
    : getUpdateForColumn(issue, columnDate, todayStr);

  return update?.responsibles || [];
};

/**
 * Получить цвет фона по типу статуса
 */
export const getStatusColor = (statusType: StatusType | null | undefined): string => {
  switch (statusType) {
    case 'CLOSED':
      return '#e6f4ea'; // зеленый фон (закрыто)
    case 'FROZEN':
      return '#e8eaed'; // серый фон (замороженный)
    case 'DONE':
      return '#c8e6c9'; // темно-зеленый фон (исполнено)
    case 'REVIEW':
      return '#f3e5f5'; // фиолетовый фон (на ревью)
    case 'TEST':
      return '#f3e5f5'; // фиолетовый фон (на тесте)
    case 'PROGRESS':
      return '#e1f5fe'; // голубой фон (в работе)
    case 'BACKLOG':
    default:
      return '#fff'; // белый фон по умолчанию
  }
};

/**
 * Получить цвет рамки по типу статуса
 */
export const getStatusBorderColor = (statusType: StatusType | null | undefined): string => {
  switch (statusType) {
    case 'CLOSED':
      return '#34a853'; // зеленая рамка (закрыто)
    case 'FROZEN':
      return '#5f6368'; // серая рамка (замороженный)
    case 'DONE':
      return '#27ae60'; // темно-зеленая рамка (исполнено)
    case 'REVIEW':
      return '#6a1b9a'; // фиолетовая рамка (на ревью)
    case 'TEST':
      return '#6a1b9a'; // фиолетовая рамка (на тесте)
    case 'PROGRESS':
      return '#01579b'; // темно-голубая рамка (в работе)
    case 'BACKLOG':
    default:
      return 'transparent'; // без рамки
  }
};

/**
 * Получить информацию о статусе (иконка, цвет, название)
 */
export const getStatusInfo = (statusType: StatusType | null | undefined) => {

  const statusMap: Record<
    string,
    { label: string; icon: any; bgColor: string; iconColor: string; borderColor: string }
  > = {
    CLOSED: {
      label: 'Закрыто',
      icon: CheckOutlined,
      bgColor: '#e6f4ea',
      iconColor: '#388e3c',
      borderColor: '#34a853',
    },
    FROZEN: {
      label: 'Заморожено',
      icon: PauseOutlined,
      bgColor: '#e8eaed',
      iconColor: '#5f6368',
      borderColor: '#5f6368',
    },
    DONE: {
      label: 'Исполнено',
      icon: CheckOutlined,
      bgColor: '#c8e6c9',
      iconColor: '#2e7d32',
      borderColor: '#27ae60',
    },
    REVIEW: {
      label: 'На ревью',
      icon: RightOutlined,
      bgColor: '#f3e5f5',
      iconColor: '#7b1fa2',
      borderColor: '#6a1b9a',
    },
    TEST: {
      label: 'На тесте',
      icon: RightOutlined,
      bgColor: '#f3e5f5',
      iconColor: '#7b1fa2',
      borderColor: '#6a1b9a',
    },
    PROGRESS: {
      label: 'В работе',
      icon: RightOutlined,
      bgColor: '#e1f5fe',
      iconColor: '#0277bd',
      borderColor: '#01579b',
    },
    BACKLOG: {
      label: 'Бэклог',
      icon: RightOutlined,
      bgColor: '#f5f5f5',
      iconColor: '#666',
      borderColor: '#424242',
    },
  };

  return statusMap[statusType || 'BACKLOG'] || statusMap['BACKLOG'];
};

/**
 * Получить отображаемую дату из обновления
 * Если есть createdAt (ISO формат), форматируем с временем
 * Иначе используем поле date
 */
export const getDisplayDate = (update: DailyUpdate | null): string => {
  if (!update) return '';

  // Если есть createdAt (ISO формат с временем), форматируем его с временем
  if (update.createdAt) {
    return formatISODateTimeForDisplay(update.createdAt);
  }

  // Иначе используем поле date (которое может быть 'ДД.ММ.ГГГГ' или 'today')
  return update.date || '';
};
