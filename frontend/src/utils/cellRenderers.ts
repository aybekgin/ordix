/**
 * Cell Rendering Utilities
 * Extracted from ProjectDetailsPage for better reusability and testability
 */

interface DailyUpdate {
  id?: string;
  date: string;
  comment: string;
  highlight?: string;
  statusType?: string;
  originalComment?: string;
  responsibles?: { id: string; name: string; account: string }[];
}

interface Issue {
  id: string;
  number?: number | null;
  question: string;
  updates: DailyUpdate[];
  due_date?: string;
  parent_id?: string | null;
  isTemporary?: boolean;
  isNew?: boolean;
  parentIssueId?: string | null;
}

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

  if (columnDate === 'today' || columnDate === todayStr) {
    // Для колонки "Сегодня" берем ПОСЛЕДНИЙ (самый свежий) комментарий
    const todayUpdates = issue.updates.filter((u) => u.date === 'today' || u.date === todayStr);
    return todayUpdates.length > 0 ? todayUpdates[todayUpdates.length - 1] : undefined;
  }

  // Для остальных дат ищем точное совпадение
  return issue.updates.find((u) => u.date === columnDate);
};

/**
 * Получить второй по свежести комментарий (для колонки "Предыдущие комментарии")
 * Логика:
 * 1. Если есть несколько комментариев с датой 'today' → вернуть предпоследний из них
 * 2. Если есть только 1 комментарий 'today' → вернуть последний не-'today'
 * 3. Если нет комментариев 'today' → вернуть последний вообще
 */
export const getPreviousComment = (issue: Issue, todayStr: string): DailyUpdate | null => {
  if (issue.updates.length === 0) return null;

  // Сортируем все комментарии по дате (новые в конце)
  const sortedUpdates = [...issue.updates].sort((a, b) => {
    const dateA = new Date(a.date === 'today' ? todayStr : a.date);
    const dateB = new Date(b.date === 'today' ? todayStr : b.date);
    return dateA.getTime() - dateB.getTime();
  });

  const todayComments = sortedUpdates.filter((u) => u.date === 'today' || u.date === todayStr);
  // Исключаем не только 'today', но и текущую дату (todayStr), чтобы избежать показывать текущее обновление
  const nonTodayComments = sortedUpdates.filter((u) => {
    const updateDate = u.date === 'today' ? todayStr : u.date;
    return updateDate !== todayStr;
  });

  // Если есть 2+ комментариев 'today' → вернуть предпоследний из них
  if (todayComments.length >= 2) {
    return todayComments[todayComments.length - 2];
  }

  // Если есть старые комментарии (не сегодня) → вернуть последний из них
  if (nonTodayComments.length > 0) {
    return nonTodayComments[nonTodayComments.length - 1];
  }

  // Если нет старых комментариев → вернуть null (нет "Предыдущих")
  return null;
};

/**
 * Получить текст ячейки (комментарий)
 */
export const getCellText = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string,
  textareaRefs: Record<string, HTMLTextAreaElement | null>
): string => {
  if (columnDate === null) return '';

  // Сначала проверяем если есть текущее значение в textarea рефе (для мгновенного отображения)
  const cellKey = `${issue.id}-${columnDate}`;
  const textareaElement = textareaRefs[cellKey];
  if (textareaElement) {
    return textareaElement.value || '';
  }

  // Иначе берем из состояния (для загрузки/инициализации)
  if (columnDate === 'last') {
    const previousComment = getPreviousComment(issue, todayStr);
    return previousComment?.comment || '';
  }

  const update = getUpdateForColumn(issue, columnDate, todayStr);
  return update?.comment || '';
};

/**
 * Получить цвет фона ячейки (highlight)
 */
export const getCellHighlight = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): string | undefined => {
  if (columnDate === null) return undefined;

  if (columnDate === 'last') {
    const previousComment = getPreviousComment(issue, todayStr);
    return previousComment?.highlight;
  }

  const update = getUpdateForColumn(issue, columnDate, todayStr);
  return update?.highlight;
};

/**
 * Получить тип статуса ячейки
 */
export const getCellStatusType = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): string | undefined => {
  if (columnDate === null) return undefined;

  if (columnDate === 'last') {
    const previousComment = getPreviousComment(issue, todayStr);
    return previousComment?.statusType;
  }

  const update = getUpdateForColumn(issue, columnDate, todayStr);
  return update?.statusType;
};

/**
 * Получить список ответственных за ячейку
 */
export const getCellResponsibles = (
  issue: Issue,
  columnDate: string | null,
  todayStr: string
): { id: string; name: string; account: string }[] => {
  if (columnDate === null) return [];

  if (columnDate === 'last') {
    const previousComment = getPreviousComment(issue, todayStr);
    return previousComment?.responsibles || [];
  }

  const update = getUpdateForColumn(issue, columnDate, todayStr);
  return update?.responsibles || [];
};

/**
 * Получить цвет фона по типу статуса
 */
export const getStatusColor = (statusType: string | undefined): string => {
  switch (statusType) {
    case 'IMPROVEMENT':
      return '#e3f2fd'; // синий фон (улучшение)
    case 'DECLINE':
      return '#fff3e0'; // оранжевый фон (снижение)
    case 'CLOSED':
      return '#e6f4ea'; // зеленый фон (закрыто)
    case 'FROZEN':
      return '#e8eaed'; // серый фон (замороженный)
    case 'DONE':
      return '#c8e6c9'; // темно-зеленый фон (исполнено)
    case 'REVIEW':
      return '#f3e5f5'; // фиолетовый фон (на рассмотрение)
    case 'TEST':
      return '#f3e5f5'; // фиолетовый фон (на тестировании)
    case 'PROGRESS':
      return '#e1f5fe'; // голубой фон (в работе)
    case 'BACKLOG':
      return '#f5f5f5'; // светло-серый фон (бэклог)
    case 'NORMAL':
    default:
      return '#fff'; // белый фон по умолчанию
  }
};

/**
 * Получить цвет рамки по типу статуса
 */
export const getStatusBorderColor = (statusType: string | undefined): string => {
  switch (statusType) {
    case 'IMPROVEMENT':
      return '#1f73e8'; // синяя рамка (улучшение)
    case 'DECLINE':
      return '#e65100'; // оранжевая рамка (снижение)
    case 'CLOSED':
      return '#34a853'; // зеленая рамка (закрыто)
    case 'FROZEN':
      return '#5f6368'; // серая рамка (замороженный)
    case 'DONE':
      return '#27ae60'; // темно-зеленая рамка (исполнено)
    case 'REVIEW':
      return '#6a1b9a'; // фиолетовая рамка (на рассмотрение)
    case 'TEST':
      return '#6a1b9a'; // фиолетовая рамка (на тестировании)
    case 'PROGRESS':
      return '#01579b'; // темно-голубая рамка (в работе)
    case 'BACKLOG':
      return '#424242'; // темно-серая рамка (бэклог)
    case 'NORMAL':
    default:
      return 'transparent'; // без рамки
  }
};

/**
 * Получить информацию о статусе (иконка, цвет, название)
 */
export const getStatusInfo = (
  statusType: string | undefined,
  iconComponents: {
    ArrowUpOutlined: any;
    ArrowDownOutlined: any;
    CheckOutlined: any;
    PauseOutlined: any;
    RightOutlined: any;
  }
) => {
  const { ArrowUpOutlined, ArrowDownOutlined, CheckOutlined, PauseOutlined, RightOutlined } =
    iconComponents;

  const statusMap: Record<
    string,
    { label: string; icon: any; bgColor: string; iconColor: string; borderColor: string }
  > = {
    IMPROVEMENT: {
      label: 'Улучшение',
      icon: ArrowUpOutlined,
      bgColor: '#e3f2fd',
      iconColor: '#1976d2',
      borderColor: '#1f73e8',
    },
    DECLINE: {
      label: 'Снижение',
      icon: ArrowDownOutlined,
      bgColor: '#fff3e0',
      iconColor: '#f57c00',
      borderColor: '#e65100',
    },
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
    NORMAL: {
      label: 'Обычный',
      icon: RightOutlined,
      bgColor: '#fff',
      iconColor: '#999',
      borderColor: '#999',
    },
    DONE: {
      label: 'Исполнено',
      icon: CheckOutlined,
      bgColor: '#c8e6c9',
      iconColor: '#2e7d32',
      borderColor: '#27ae60',
    },
    REVIEW: {
      label: 'На рассмотрение',
      icon: RightOutlined,
      bgColor: '#f3e5f5',
      iconColor: '#7b1fa2',
      borderColor: '#6a1b9a',
    },
    TEST: {
      label: 'На тестировании',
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

  return statusMap[statusType || 'NORMAL'] || statusMap['NORMAL'];
};
