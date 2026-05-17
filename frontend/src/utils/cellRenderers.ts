// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Cell Rendering Utilities
 * Extracted from ProjectDetailsPage for better reusability and testability
 */

import { ArrowUpOutlined, ArrowDownOutlined, CheckOutlined, PauseOutlined, RightOutlined, StopOutlined, IssuesCloseOutlined, FileSearchOutlined, FileOutlined } from '@ant-design/icons';
import type { Issue, DailyUpdate, StatusType } from '../types';
import { formatDateForDisplay, formatISODateTimeForDisplay } from './dateUtils';
import { getLastItem, getSecondLastItem, getComparableDate, isTodayDate } from './dateHelpers';
import i18n from '../i18n';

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

  // For snapshot column (sprint release) - show first update
  if (columnDate === 'snapshot') {
    const firstUpdate = issue.updates[0];
    return firstUpdate?.comment || '';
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

  if (columnDate === 'snapshot') {
    return issue.updates[0]?.highlight;
  }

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

  if (columnDate === 'snapshot') {
    return issue.updates[0]?.statusType;
  }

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

  if (columnDate === 'snapshot') {
    return issue.updates[0]?.responsibles || [];
  }

  const update = columnDate === 'last'
    ? getPreviousComment(issue, todayStr)
    : getUpdateForColumn(issue, columnDate, todayStr);

  return update?.responsibles || [];
};

/**
 * Получить цвет фона по типу статуса (для ячеек таблицы)
 * Используем светлые версии основных цветов статусов
 */
export const getStatusColor = (statusType: StatusType | null | undefined): string => {
  switch (statusType) {
    case 'BACKLOG':
      return '#f5f5f5'; // светло-серый фон
    case 'PROGRESS':
      return '#e6f7ff'; // светло-синий фон
    case 'FROZEN':
      return '#fffbe6'; // светло-желтый фон
    case 'REVIEW':
      return '#fff7e6'; // светло-оранжевый фон
    case 'TEST':
      return '#fff1f0'; // светло-красный фон
    case 'DONE':
      return '#f6ffed'; // светло-зеленый фон
    case 'CLOSED':
      return '#e8f5e9'; // темно-зеленый фон (светлая версия)
    default:
      return '#fff'; // белый фон по умолчанию
  }
};

/**
 * Получить цвет рамки по типу статуса
 */
export const getStatusBorderColor = (statusType: StatusType | null | undefined): string => {
  switch (statusType) {
    case 'BACKLOG':
      return '#808080'; // серый
    case 'PROGRESS':
      return '#1890ff'; // синий
    case 'FROZEN':
      return '#faad14'; // желтый
    case 'REVIEW':
      return '#fa8c16'; // оранжевый
    case 'TEST':
      return '#f5222d'; // красный
    case 'DONE':
      return '#52c41a'; // зеленый
    case 'CLOSED':
      return '#389e0d'; // темно-зеленый
    default:
      return 'transparent'; // без рамки
  }
};

/**
 * Получить информацию о статусе (иконка, цвет, название)
 */
export const getStatusInfo = (statusType: StatusType | null | undefined) => {
  const tr = (key: string) => i18n.t(`status.${key}`);

  const statusMap: Record<
    string,
    { label: string; icon: any; bgColor: string; iconColor: string; borderColor: string }
  > = {
    BACKLOG: {
      label: tr('BACKLOG'),
      icon: FileOutlined,
      bgColor: '#f5f5f5',
      iconColor: '#808080',
      borderColor: '#808080',
    },
    PROGRESS: {
      label: tr('PROGRESS'),
      icon: RightOutlined,
      bgColor: '#e6f7ff',
      iconColor: '#1890ff',
      borderColor: '#1890ff',
    },
    FROZEN: {
      label: tr('FROZEN'),
      icon: PauseOutlined,
      bgColor: '#fffbe6',
      iconColor: '#faad14',
      borderColor: '#faad14',
    },
    REVIEW: {
      label: tr('REVIEW'),
      icon: FileSearchOutlined,
      bgColor: '#fff0f6',
      iconColor: '#eb2f96',
      borderColor: '#eb2f96',
    },
    TEST: {
      label: tr('TEST'),
      icon: IssuesCloseOutlined,
      bgColor: '#f9f0ff',
      iconColor: '#722ed1',
      borderColor: '#722ed1',
    },
    DONE: {
      label: tr('DONE'),
      icon: CheckOutlined,
      bgColor: '#f6ffed',
      iconColor: '#52c41a',
      borderColor: '#52c41a',
    },
    CLOSED: {
      label: tr('CLOSED'),
      icon: StopOutlined,
      bgColor: '#e8f5e9',
      iconColor: '#389e0d',
      borderColor: '#389e0d',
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
