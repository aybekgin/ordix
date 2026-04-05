import { useState, useEffect, useRef } from 'react';
import { Button, Input, Spin, App as AntApp, Breadcrumb, Modal, DatePicker, Tag, Avatar } from 'antd';
import { SearchOutlined, CalendarOutlined, PlusOutlined, DeleteOutlined, UserOutlined, UserAddOutlined, ArrowUpOutlined, ArrowDownOutlined, CheckOutlined, PauseOutlined, RightOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate, useParams } from 'react-router-dom';
import { issueAPI, taskStatusAPI, projectAPI, projectColumnAPI, userAPI } from '../services/api';
import CommandAutocomplete from '../components/CommandAutocomplete';
import ColumnVisibilityMenu from '../components/ColumnVisibilityMenu';
import IssueDetailsPanel from '../components/IssueDetailsPanel';
import IssueChartPanel from '../components/IssueChartPanel';
import DraggableIssueRow from '../components/DraggableIssueRow';
import { parseCommand, getCommandSuggestions } from '../utils/commandParser';
import type { ProjectColumn } from '../types';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface DailyUpdate {
  id?: string; // ID обновления в БД (TaskStatusUpdate)
  date: string;
  comment: string;
  highlight?: string; // для цветного фона
  statusType?: string;
  originalComment?: string; // для отслеживания изменений
  responsibles?: { id: string; name: string; account: string }[]; // ответственные за это обновление
}

interface Issue {
  id: string;
  number?: number | null; // Номер задачи в проекте
  question: string;
  updates: DailyUpdate[];
  due_date?: string; // YYYY-MM-DD format
  parent_id?: string | null; // ID родительской задачи для подзадач
  isTemporary?: boolean; // Флаг для отслеживания новых issue (не сохранены)
  isNew?: boolean; // Флаг для отслеживания недавно созданных issue (сохранены, но новые)
  parentIssueId?: string | null; // ID issue, после которого была добавлена эта временная строка
}

interface ColumnHeader {
  date: string | null;
  label: string;
}

// Временные данные из скрина (fallback)
const MOCK_DATA: Issue[] = [
  {
    id: '1',
    question: 'Issue',
    updates: [
      { date: '23.февр', comment: '' },
      { date: '26.февр', comment: '' },
      { date: 'today', comment: '' },
    ],
  },
  {
    id: '2',
    question: 'Ресурсы для ИИ',
    updates: [
      { date: '23.февр', comment: 'Должны были выдать ресурсы. АЕ должен был запустить.' },
      { date: '26.февр', comment: 'Пред сам переговорит' },
      { date: 'today', comment: '' },
    ],
  },
  {
    id: '3',
    question: 'Переименование должностей зависло у финов',
    updates: [
      { date: '23.февр', comment: 'На Абильхане' },
      { date: '26.февр', comment: 'Галымкан должен посмотреть' },
      { date: 'today', comment: '' },
    ],
  },
  {
    id: '4',
    question: 'ЕАБР данные под дох/расх части',
    updates: [
      { date: '23.февр', comment: 'Застряли на согласовании у Шынара. У ДМФО. После согласования нужен зум Ерқіном(Быш.дир ДЦГУ)' },
      { date: '26.февр', comment: 'Закрыт' },
      { date: 'today', comment: '' },
    ],
  },
  {
    id: '5',
    question: 'СДФ интеграция',
    updates: [
      { date: '23.февр', comment: 'Нужна схема взаимодействия. Регламентов нет. Совещание с Жулдузу РП КГД' },
      { date: '26.февр', comment: 'Нужно встретиться с Габиденом. Нужно чтобы Пред сам с ним назначил', highlight: 'yellow' },
      { date: 'today', comment: 'Отработали последнюю итерацию. На стороне юристов. Доступ открыли.' },
    ],
  },
  {
    id: '6',
    question: 'Приказ по ЦКФ не подписан.',
    updates: [
      { date: '23.февр', comment: 'ДТА Макси Борулько, ожидаем доступ' },
      { date: '26.февр', comment: '' },
      { date: 'today', comment: '' },
    ],
  },
  {
    id: '7',
    question: 'Приказ по опыте ЦПГ запущен',
    updates: [
      { date: '23.февр', comment: 'Ожидаем согласование' },
      { date: '26.февр', comment: 'У юристов. Приказ запущен' },
      { date: 'today', comment: '' },
    ],
  },
  {
    id: '8',
    question: 'БФД HR вопрос',
    updates: [
      { date: '23.февр', comment: 'Идет расчет необходимого количества людей от разработов Платформы' },
      { date: '26.февр', comment: '' },
      { date: 'today', comment: 'Ждем ресурсы.' },
    ],
  },
  {
    id: '9',
    question: 'РГФ ИИ через ИШ (МНЭ)',
    updates: [
      { date: '23.февр', comment: 'В работе сервис. Заявку подали, чтобы добавили сервер в зоне ЕТС. (есть ДМЗ).' },
      { date: '26.февр', comment: '' },
      { date: 'today', comment: 'Ждем ДТА' },
    ],
  },
  {
    id: '10',
    question: 'РГФ ИИ через ИШ (МФ)',
    updates: [
      { date: '23.февр', comment: 'Ожидаем протокол' },
      { date: '26.февр', comment: '' },
      { date: 'today', comment: '' },
    ],
  },
];

export default function ProjectDetailsPage() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId: string }>();
  const { message } = AntApp.useApp();

  const [issues, setIssues] = useState<Issue[]>(MOCK_DATA);
  const [projectName, setProjectName] = useState<string>('');
  const [projectCode, setProjectCode] = useState<string>('');
  const [projectPath, setProjectPath] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [activeCellKey, setActiveCellKey] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState(0);
  const [projectColumns, setProjectColumns] = useState<ProjectColumn[]>([]);
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const [editingCellKey, setEditingCellKey] = useState<string | null>(null);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [editingDeadlineId, setEditingDeadlineId] = useState<string | null>(null);
  const [editingResponsibleCellKey, setEditingResponsibleCellKey] = useState<string | null>(null);
  const [responsibleSearchInput, setResponsibleSearchInput] = useState('');
  const [responsibleSearchResults, setResponsibleSearchResults] = useState<any[]>([]);
  const [hoveredCellKey, setHoveredCellKey] = useState<string | null>(null);
  const [selectedResponsibleIndex, setSelectedResponsibleIndex] = useState<number>(-1);
  const [statusMenuCellKey, setStatusMenuCellKey] = useState<string | null>(null);
  const [showAddIssueRow, setShowAddIssueRow] = useState(false);
  const [hoverTableHeader, setHoverTableHeader] = useState(false);
  const [hoverButton, setHoverButton] = useState(false);
  const [focusIssueId, setFocusIssueId] = useState<string | null>(null);
  const [dragListeners, setDragListeners] = useState<Record<string, { listeners: any; attributes: any }>>({});
  const textareaRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});
  const originalQuestionRefs = useRef<Record<string, string>>({});

  // Настройка sensors для drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor, {
      distance: 8, // Минимум 8 пикселей перемещения для начала dragging
    })
  );

  // Обработчик события при завершении dragging
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    // Если перетащили на то же место, ничего не делаем
    if (!over || active.id === over.id) {
      return;
    }

    const activeIndex = issues.findIndex((i) => i.id === active.id);
    const overIndex = issues.findIndex((i) => i.id === over.id);

    if (activeIndex === -1 || overIndex === -1) {
      return;
    }

    // Создаем новый массив с переставленными элементами
    const newIssues = [...issues];
    const [movedIssue] = newIssues.splice(activeIndex, 1);
    newIssues.splice(overIndex, 0, movedIssue);

    // Обновляем локальное состояние для мгновенной визуальной обратной связи
    setIssues(newIssues);

    // Отправляем обновленный порядок на бэкенд
    if (projectId) {
      try {
        await issueAPI.updateOrder(projectId, active.id as string, overIndex);
      } catch (error) {
        console.error('Failed to update issue order:', error);
        // Если ошибка, откатываем локальное изменение
        setIssues(issues);
        message.error({
          content: '✗ Ошибка при изменении порядка',
          duration: 2,
          style: { marginTop: '20px' },
        });
      }
    }
  };

  // Получаем сегодняшнюю дату один раз для использования везде
  const today = new Date();
  const todayStr = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;

  // Закрываем меню статусов при нажатии Escape или клике снаружи
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && statusMenuCellKey) {
        setStatusMenuCellKey(null);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (statusMenuCellKey) {
        const target = e.target as HTMLElement;
        // Проверяем, был ли клик на элемент меню или его содержимое
        if (!target.closest('[data-status-menu]')) {
          setStatusMenuCellKey(null);
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [statusMenuCellKey]);

  // Устанавливаем фокус на поле "Вопрос" новой задачи
  useEffect(() => {
    if (focusIssueId) {
      const cellKey = `${focusIssueId}-null`;
      const textarea = textareaRefs.current[cellKey];
      if (textarea) {
        textarea.focus();
        // Переместить курсор в конец текста
        setTimeout(() => {
          textarea.selectionStart = textarea.value.length;
          textarea.selectionEnd = textarea.value.length;
        }, 0);
      }
      setFocusIssueId(null);
    }
  }, [focusIssueId]);

  // Загрузим данные с бэкенда при монтировании
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        if (projectId) {
          // Fetch project details to get the project name and code
          const projectResponse = await projectAPI.getById(projectId);
          setProjectName(projectResponse.data.name || '');
          setProjectCode(projectResponse.data.code || '');

          // Fetch project path (breadcrumb)
          try {
            const pathResponse = await projectAPI.getPath(projectId);
            // Reverse path to get from root to current project
            const path = (pathResponse.data || []).reverse().map((p: any) => ({
              id: p.id,
              name: p.name,
            }));
            setProjectPath(path);
          } catch (error) {
            console.error('Failed to fetch project path');
            setProjectPath([{ id: projectId, name: projectResponse.data.name || '' }]);
          }

          // Fetch issues
          const issuesResponse = await issueAPI.getByProjectWithUpdates(projectId);
          const data = issuesResponse.data;

          // Преобразуем данные в нужный формат
          let transformedIssues = data.map((issue: any) => ({
            id: issue.id,
            number: issue.number, // Номер задачи для отображения в коде
            question: issue.question,
            due_date: issue.due_date,
            parent_id: issue.parent_id, // Добавляем parent_id для отличия подзадач
            updates: issue.updates.map((update: any) => ({
              id: update.id, // Сохраняем ID обновления для последующих операций
              date: update.date,
              comment: update.comment,
              statusType: update.statusType,
              originalComment: update.comment, // Запоминаем исходный комментарий
              responsibles: update.responsibles || [], // Сохраняем массив ответственных
            })),
          }));

          // Не добавляем пустую строку по умолчанию - она будет показана только при нажатии кнопки плюс

          setIssues(transformedIssues);

          // Fetch project columns
          try {
            const columnsResponse = await projectColumnAPI.getAll(projectId);
            setProjectColumns(columnsResponse.data);

            // Загружаем скрытые столбцы из localStorage
            const stored = localStorage.getItem(`hidden-columns-${projectId}`);
            if (stored) {
              setHiddenColumns(new Set(JSON.parse(stored)));
            }
          } catch (error) {
            console.error('Failed to load project columns:', error);
          }
        }
      } catch (error) {
        console.error('Failed to load data:', error);
        // Используем mock data если произойдет ошибка
        setIssues(MOCK_DATA);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [projectId]);

  // Генерируем заголовки столбцов на основе projectColumns и данных
  const generateColumnHeaders = (): ColumnHeader[] => {
    const headers: ColumnHeader[] = [
      { date: null, label: 'Вопрос' },
      { date: 'last', label: 'Предыдущие комментарии' },
      { date: 'today', label: 'Сегодня' },
      { date: 'deadline', label: 'Срок' },
    ];

    return headers;
  };

  const columnHeaders = generateColumnHeaders();

  // Обработчик скрытия/показа столбца
  const handleToggleColumnVisibility = (columnId: string, isVisible: boolean) => {
    const newHidden = new Set(hiddenColumns);
    if (isVisible) {
      newHidden.delete(columnId);
    } else {
      newHidden.add(columnId);
    }
    setHiddenColumns(newHidden);

    // Сохраняем в localStorage
    if (projectId) {
      localStorage.setItem(`hidden-columns-${projectId}`, JSON.stringify(Array.from(newHidden)));
    }
  };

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

    // Сначала проверяем если есть текущее значение в textarea рефе (для мгновенного отображения)
    const cellKey = `${issue.id}-${columnDate}`;
    const textareaElement = textareaRefs.current[cellKey];
    if (textareaElement) {
      return textareaElement.value || '';
    }

    // Иначе берем из состояния (для загрузки/инициализации)
    let update: DailyUpdate | undefined;
    if (columnDate === 'today' || columnDate === todayStr) {
      // Для колонки "Сегодня" берем ПОСЛЕДНИЙ (самый свежий) комментарий с датой 'today'
      const todayUpdates = issue.updates.filter((u) => u.date === 'today' || u.date === todayStr);
      update = todayUpdates.length > 0 ? todayUpdates[todayUpdates.length - 1] : undefined;
    } else if (columnDate === 'last') {
      // Для колонки "Предыдущие комментарии" используем новую логику getPreviousComment
      const previousComment = getPreviousComment(issue);
      return previousComment?.comment || '';
    } else {
      update = issue.updates.find((u) => u.date === columnDate);
    }

    return update?.comment || '';
  };

  const getCellHighlight = (issue: Issue, columnDate: string | null): string | undefined => {
    if (columnDate === null) return undefined;

    let update: DailyUpdate | undefined;
    if (columnDate === 'today' || columnDate === todayStr) {
      // Для колонки "Сегодня" берем ПОСЛЕДНИЙ комментарий с датой 'today'
      const todayUpdates = issue.updates.filter((u) => u.date === 'today' || u.date === todayStr);
      update = todayUpdates.length > 0 ? todayUpdates[todayUpdates.length - 1] : undefined;
    } else if (columnDate === 'last') {
      // Для колонки "Предыдущие комментарии" используем getPreviousComment
      const previousComment = getPreviousComment(issue);
      return previousComment?.highlight;
    } else {
      update = issue.updates.find((u) => u.date === columnDate);
    }

    return update?.highlight;
  };

  const getCellStatusType = (issue: Issue, columnDate: string | null): string | undefined => {
    if (columnDate === null) return undefined;

    let update: DailyUpdate | undefined;
    if (columnDate === 'today' || columnDate === todayStr) {
      // Для колонки "Сегодня" берем ПОСЛЕДНИЙ комментарий с датой 'today'
      const todayUpdates = issue.updates.filter((u) => u.date === 'today' || u.date === todayStr);
      update = todayUpdates.length > 0 ? todayUpdates[todayUpdates.length - 1] : undefined;
    } else if (columnDate === 'last') {
      // Для колонки "Предыдущие комментарии" используем getPreviousComment
      const previousComment = getPreviousComment(issue);
      return previousComment?.statusType;
    } else {
      update = issue.updates.find((u) => u.date === columnDate);
    }

    return update?.statusType;
  };

  const getCellResponsibles = (issue: Issue, columnDate: string | null): { id: string; name: string; account: string }[] => {
    if (columnDate === null) return [];

    let update: DailyUpdate | undefined;
    if (columnDate === 'today' || columnDate === todayStr) {
      // Для колонки "Сегодня" берем ПОСЛЕДНИЙ комментарий с датой 'today'
      const todayUpdates = issue.updates.filter((u) => u.date === 'today' || u.date === todayStr);
      update = todayUpdates.length > 0 ? todayUpdates[todayUpdates.length - 1] : undefined;
    } else if (columnDate === 'last') {
      const previousComment = getPreviousComment(issue);
      return previousComment?.responsibles || [];
    } else {
      update = issue.updates.find((u) => u.date === columnDate);
    }

    return update?.responsibles || [];
  };

  const getStatusColor = (statusType: string | undefined): string => {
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

  const getStatusBorderColor = (statusType: string | undefined): string => {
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

  // Функция для получения информации о статусе (иконка, цвет, название)
  const getStatusInfo = (statusType: string | undefined) => {
    const statusMap: Record<string, { label: string; icon: any; bgColor: string; iconColor: string; borderColor: string }> = {
      'IMPROVEMENT': {
        label: 'Улучшение',
        icon: ArrowUpOutlined,
        bgColor: '#e3f2fd',
        iconColor: '#1976d2',
        borderColor: '#1f73e8',
      },
      'DECLINE': {
        label: 'Снижение',
        icon: ArrowDownOutlined,
        bgColor: '#fff3e0',
        iconColor: '#f57c00',
        borderColor: '#e65100',
      },
      'CLOSED': {
        label: 'Закрыто',
        icon: CheckOutlined,
        bgColor: '#e6f4ea',
        iconColor: '#388e3c',
        borderColor: '#34a853',
      },
      'FROZEN': {
        label: 'Заморожено',
        icon: PauseOutlined,
        bgColor: '#e8eaed',
        iconColor: '#5f6368',
        borderColor: '#5f6368',
      },
      'NORMAL': {
        label: 'Обычный',
        icon: RightOutlined,
        bgColor: '#fff',
        iconColor: '#999',
        borderColor: '#999',
      },
      'DONE': {
        label: 'Исполнено',
        icon: CheckOutlined,
        bgColor: '#c8e6c9',
        iconColor: '#2e7d32',
        borderColor: '#27ae60',
      },
      'REVIEW': {
        label: 'На рассмотрение',
        icon: RightOutlined,
        bgColor: '#f3e5f5',
        iconColor: '#7b1fa2',
        borderColor: '#6a1b9a',
      },
      'TEST': {
        label: 'На тестировании',
        icon: RightOutlined,
        bgColor: '#f3e5f5',
        iconColor: '#7b1fa2',
        borderColor: '#6a1b9a',
      },
      'PROGRESS': {
        label: 'В работе',
        icon: RightOutlined,
        bgColor: '#e1f5fe',
        iconColor: '#0277bd',
        borderColor: '#01579b',
      },
      'BACKLOG': {
        label: 'Бэклог',
        icon: RightOutlined,
        bgColor: '#f5f5f5',
        iconColor: '#616161',
        borderColor: '#424242',
      },
    };

    return statusMap[statusType || 'NORMAL'] || statusMap['NORMAL'];
  };

  const getLastCommentStatus = (issue: Issue): string | undefined => {
    if (issue.updates.length === 0) return undefined;

    // Получаем самый новый комментарий
    let latestUpdate: DailyUpdate | undefined;
    let latestDate = new Date(0);

    for (const update of issue.updates) {
      const updateDate = new Date(update.date === 'today' ? todayStr : update.date);
      if (updateDate > latestDate) {
        latestDate = updateDate;
        latestUpdate = update;
      }
    }

    return latestUpdate?.statusType;
  };

  // Получить последний комментарий (исключая сегодняшний)
  const getLastComment = (issue: Issue): DailyUpdate | null => {
    if (issue.updates.length === 0) return null;

    // Находим все комментарии кроме сегодняшних
    const nonTodayUpdates = issue.updates.filter((u) => u.date !== 'today' && u.date !== todayStr);

    if (nonTodayUpdates.length === 0) return null;

    // Находим самый свежий из них
    let latestUpdate = nonTodayUpdates[0];
    let latestDate = new Date(latestUpdate.date);

    for (let i = 1; i < nonTodayUpdates.length; i++) {
      const updateDate = new Date(nonTodayUpdates[i].date);
      if (updateDate > latestDate) {
        latestDate = updateDate;
        latestUpdate = nonTodayUpdates[i];
      }
    }

    return latestUpdate;
  };

  // Получить второй по свежести комментарий (для колонки "Предыдущие комментарии")
  const getPreviousComment = (issue: Issue): DailyUpdate | null => {
    if (issue.updates.length === 0) return null;

    // Сортируем все комментарии по дате (новые в конце)
    const sortedUpdates = [...issue.updates].sort((a, b) => {
      const dateA = new Date(a.date === 'today' ? todayStr : a.date);
      const dateB = new Date(b.date === 'today' ? todayStr : b.date);
      return dateA.getTime() - dateB.getTime();
    });

    // Логика:
    // 1. Если есть несколько комментариев с датой 'today' → вернуть предпоследний из них
    // 2. Если есть только 1 комментарий 'today' → вернуть последний не-'today'
    // 3. Если нет комментариев 'today' → вернуть последний вообще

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


  const handleSetResponsible = async (issueId: string, columnDate: string | null, user: { id: string; name: string; account: string }) => {
    try {
      console.log('handleSetResponsible called:', { issueId, columnDate, user });

      const issue = issues.find(i => i.id === issueId);
      if (!issue) {
        console.error('Issue not found:', issueId);
        return;
      }

      // Находим нужное обновление
      let update = null;
      if (columnDate === 'last') {
        update = getPreviousComment(issue);
      } else {
        const dateToUse = (columnDate === 'today' || columnDate === todayStr) ? 'today' : columnDate;
        update = issue.updates.find((u) => u.date === dateToUse || u.date === columnDate || (columnDate === 'today' && u.date === todayStr));
      }

      if (!update || !update.id) {
        console.error('Update not found or has no ID:', update);
        return;
      }

      // Получаем текущих ответственных
      const currentResponsibles = update.responsibles || [];

      // Проверяем, не добавлен ли уже этот пользователь
      if (currentResponsibles.some(r => r.id === user.id)) {
        message.info('Этот пользователь уже в списке ответственных');
        return;
      }

      // Добавляем нового ответственного в список
      const updatedResponsibles = [...currentResponsibles, user];

      console.log('Adding responsible:', { updateId: update.id, newResponsibles: updatedResponsibles });

      // Отправляем на бэкенд - отправляем JSON со списком ответственных
      const response = await taskStatusAPI.update(update.id, {
        responsibles: updatedResponsibles,
      });

      console.log('Backend response:', response);

      // Обновляем локальное состояние только после успешного ответа бэкенда
      setIssues((prevIssues) => {
        const updatedIssues = prevIssues.map((issue) => {
          if (issue.id !== issueId) return issue;

          return {
            ...issue,
            updates: issue.updates.map((upd) => {
              if (upd.id === update.id) {
                return { ...upd, responsibles: updatedResponsibles };
              }
              return upd;
            }),
          };
        });

        return updatedIssues;
      });

      message.success('Ответственный добавлен');
    } catch (error) {
      console.error('Failed to set responsible:', error);
      message.error('Ошибка при добавлении ответственного');
    }
  };

  const handleChangeStatus = async (issueId: string, columnDate: string | null, newStatus: string) => {
    try {
      const issue = issues.find(i => i.id === issueId);
      if (!issue) return;

      // Находим нужное обновление
      let update = null;
      if (columnDate === 'last') {
        update = getPreviousComment(issue);
      } else {
        const dateToUse = (columnDate === 'today' || columnDate === todayStr) ? 'today' : columnDate;
        update = issue.updates.find((u) => u.date === dateToUse || u.date === columnDate || (columnDate === 'today' && u.date === todayStr));
      }

      if (!update || !update.id) {
        console.error('Update not found or has no ID:', update);
        return;
      }

      // Отправляем на бэкенд для обновления статуса
      await taskStatusAPI.update(update.id, {
        status_type: newStatus,
      });

      // Обновляем локальное состояние
      setIssues((prevIssues) => {
        const updatedIssues = prevIssues.map((issue) => {
          if (issue.id !== issueId) return issue;

          return {
            ...issue,
            updates: issue.updates.map((upd) => {
              if (upd.id === update.id) {
                return { ...upd, statusType: newStatus };
              }
              return upd;
            }),
          };
        });

        return updatedIssues;
      });

      setStatusMenuCellKey(null);
      message.success('Статус обновлен');
    } catch (error) {
      console.error('Failed to change status:', error);
      message.error('Ошибка при изменении статуса');
    }
  };

  const handleRemoveResponsible = async (issueId: string, columnDate: string | null, responsibleId: string) => {
    try {
      const issue = issues.find(i => i.id === issueId);
      if (!issue) return;

      // Находим нужное обновление
      let update = null;
      if (columnDate === 'last') {
        update = getPreviousComment(issue);
      } else {
        const dateToUse = (columnDate === 'today' || columnDate === todayStr) ? 'today' : columnDate;
        update = issue.updates.find((u) => u.date === dateToUse || u.date === columnDate || (columnDate === 'today' && u.date === todayStr));
      }

      if (!update || !update.id) {
        console.error('Update not found or has no ID:', update);
        return;
      }

      // Получаем текущих ответственных и удаляем одного
      const currentResponsibles = update.responsibles || [];
      const updatedResponsibles = currentResponsibles.filter(r => r.id !== responsibleId);

      // Отправляем на бэкенд
      await taskStatusAPI.update(update.id, {
        responsibles: updatedResponsibles,
      });

      // Обновляем локальное состояние только после успешного ответа бэкенда
      setIssues((prevIssues) => {
        const updatedIssues = prevIssues.map((issue) => {
          if (issue.id !== issueId) return issue;

          return {
            ...issue,
            updates: issue.updates.map((upd) => {
              if (upd.id === update.id) {
                return { ...upd, responsibles: updatedResponsibles };
              }
              return upd;
            }),
          };
        });

        return updatedIssues;
      });

      message.success('Ответственный удален');
    } catch (error) {
      console.error('Failed to remove responsible:', error);
      message.error('Ошибка при удалении ответственного');
    }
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
                statusType: 'NORMAL',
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
                  statusType: 'NORMAL',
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

      const lastComment = getPreviousComment(issue);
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
          setShowAddIssueRow(false);

          // Устанавливаем фокус на textarea "Сегодня" для только что созданного issue
          setTimeout(() => {
            const cellKey = `${newIssueId}-today`;
            setEditingCellKey(cellKey);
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
        setShowAddIssueRow(false);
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
        setActiveCellKey(null);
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
    setActiveCellKey(null);
  };

  const cellWidth = 450;
  const questionColumnWidth = 525;
  const codeColumnWidth = 100;

  // Функция для получения ширины колонки в зависимости от типа
  const getColumnWidth = (date: string | null): number => {
    if (date === 'deadline') return 150;      // Узкая колонка для срока
    if (date === 'last' || date === 'today') return undefined;   // Займут всю оставшуюся ширину поровну
    return cellWidth;                          // Стандартная ширина для остальных
  };

  if (loading) {
    return (
      <div style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', height: '100vh' }}>

      {/* Сетка */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={issues.map((i) => i.id)}
          strategy={verticalListSortingStrategy}
        >
          <div style={{ flex: 1, overflow: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', backgroundColor: '#fff' }}>
            {/* Таблица с скругленными углами */}
            <div style={{ position: 'relative' }}>
        {/* Заголовки столбцов с относительным позиционированием для абсолютной кнопки */}
        <div
          style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#fff' }}
        >
        <div
          style={{ display: 'flex', marginBottom: '0', position: 'relative' }}
          onMouseEnter={() => setHoverTableHeader(true)}
          onMouseLeave={() => setHoverTableHeader(false)}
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
          onMouseEnter={() => setHoverButton(true)}
          onMouseLeave={() => setHoverButton(false)}
        >
          <Button
            type="text"
            shape="circle"
            size="large"
            icon={showAddIssueRow ? <DeleteOutlined /> : <PlusOutlined />}
            onClick={() => {
              if (!showAddIssueRow) {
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
                setShowAddIssueRow(true);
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
                setShowAddIssueRow(false);
              }
            }}
            title={showAddIssueRow ? 'Скрыть строку добавления' : 'Добавить новый вопрос'}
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
        {[...issues]
          .map((issue, issueIndex, sortedIssues) => {
            const lastStatus = getLastCommentStatus(issue);
            const issueBackgroundColor = getStatusColor(lastStatus);
            const issueBorderColor = getStatusBorderColor(lastStatus);
            const isLastIssue = issueIndex === sortedIssues.length - 1;
            const nextIssueIsSubtask = !isLastIssue && sortedIssues[issueIndex + 1].parent_id;
            const prevIssueIsSubtask = issueIndex > 0 && sortedIssues[issueIndex - 1].parent_id;

            const isFirstRow = issueIndex === 0;

            return (
          <DraggableIssueRow
            key={issue.id}
            issueId={issue.id}
            isFirstRow={isFirstRow}
            isLastIssue={isLastIssue}
            nextIssueIsSubtask={nextIssueIsSubtask}
            onMouseEnter={() => setHoverTableHeader(true)}
            onMouseLeave={() => setHoverTableHeader(false)}
            onDragListenersChange={(listeners, attributes) => {
              setDragListeners(prev => ({
                ...prev,
                [issue.id]: { listeners, attributes }
              }));
            }}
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
                setEditingCellKey(cellKey);
                setTimeout(() => {
                  const textarea = textareaRefs.current[cellKey];
                  if (textarea) {
                    textarea.focus();
                    // Переместить курсор в конец текста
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
                          // Сохраняем привязку между textarea и issue.id
                          (textareaEl as any).__issueId = issue.id;
                        }
                      }
                    }}
                    value={issue.question}
                    placeholder="Добавить вопрос"
                    onChange={(e) => {
                      // Получаем ID из ссылки на textarea, если доступна
                      let issueId = issue.id;
                      if ((e.target as any).__issueId) {
                        issueId = (e.target as any).__issueId;
                      }
                      console.log('TextField onChange:', { issueId, issueQuestion: issue.question, newValue: e.target.value });
                      handleCellChange(issueId, null, e.target.value);
                    }}
                    onPaste={(e) => {
                      handlePaste(e, issue.id, null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        e.currentTarget.blur();
                      }
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const currentValue = e.currentTarget.value.trim();

                        if (currentValue) {
                          // Если есть текст - сохраняем и добавляем новую строку
                          const newEmptyIssue = {
                            id: Math.random().toString(36).substr(2, 9),
                            question: '',
                            updates: [],
                            isTemporary: true,
                            parentIssueId: issue.id, // Сохраняем ID текущей задачи
                          };

                          setIssues((prevIssues) => {
                            // Вставляем новую строку прямо после текущей
                            const currentIndex = prevIssues.findIndex(i => i.id === issue.id);
                            if (currentIndex !== -1) {
                              const updated = [...prevIssues];
                              updated.splice(currentIndex + 1, 0, newEmptyIssue);
                              return updated;
                            }
                            return prevIssues;
                          });

                          // Устанавливаем фокус на новую задачу
                          setFocusIssueId(newEmptyIssue.id);
                        } else {
                          // Если поле пусто - просто теряем фокус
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
                      // Move cursor to end of text
                      setTimeout(() => {
                        e.target.selectionStart = e.target.value.length;
                        e.target.selectionEnd = e.target.value.length;
                      }, 0);
                    }}
                    onBlur={(e) => {
                      // Получаем ID из ссылки на textarea
                      let issueId = issue.id;
                      if ((e.target as any).__issueId) {
                        issueId = (e.target as any).__issueId;
                      }
                      const cellKey = `${issueId}-null`;
                      handleCellBlurByKey(cellKey);
                    }}
                  />
                </div>
              </div>
              <Button
                type="text"
                icon={<SearchOutlined />}
                onClick={() => setSelectedIssue(issue)}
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

              // Скрываем колонку "Предыдущие комментарии" если она скрыта
              if (header.date === 'last' && hiddenColumns.has('last')) {
                return null;
              }
              // Скрываем колонку "Сегодня" если она скрыта
              if (header.date === 'today' && hiddenColumns.has('today')) {
                return null;
              }


              const cellValue = getCellValue(issue, header.date);
              const highlight = getCellHighlight(issue, header.date);
              const statusType = getCellStatusType(issue, header.date);
              const backgroundColor = getStatusColor(statusType);
              const borderColor = getStatusBorderColor(statusType);
              const isQuestionEmpty = !issue.question.trim();

              // Для колонки "Последний комментарий" получаем дату последнего комментария
              const lastCommentDate = header.date === 'last' ? getPreviousComment(issue)?.date : null;
              const isLastCommentEmpty = header.date === 'last' && !cellValue.trim();
              const textareaElement = textareaRefs.current[`${issue.id}-${header.date}`];
              const isFocused = document.activeElement === textareaElement;

              // Special rendering for deadline column
              if (header.date === 'deadline') {
                const dueDateStr = issue.due_date;
                const dueDate = dueDateStr ? dayjs(dueDateStr) : null;

                const deadlineElement = (
                  <div
                    key={`${issue.id}-deadline`}
                    style={{
                      width: `${getColumnWidth('deadline')}px`,
                      borderRight: isLastColumn ? 'none' : '1px solid #d9d9d9',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '8px',
                      flexShrink: 0,
                      backgroundColor: '#fff',
                      cursor: isQuestionEmpty ? 'not-allowed' : 'pointer',
                      opacity: isQuestionEmpty ? 0.5 : 1,
                      minHeight: '40px',
                      position: 'relative',
                    }}
                    onClick={() => {
                      if (!isQuestionEmpty) {
                        setEditingDeadlineId(issue.id);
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
                            try {
                              const authorId = localStorage.getItem('userId') || '1771003c-b89d-41ff-b613-206bb28d8f43';
                              await issueAPI.update(issue.id, {
                                due_date: dateStr,
                                author_id: authorId,
                                create_status_update: true,
                              });
                              // Update issue in local state
                              setIssues(issues.map(i =>
                                i.id === issue.id ? { ...i, due_date: dateStr } : i
                              ));
                              message.success('Срок обновлен');
                            } catch (error) {
                              message.error('Ошибка при обновлении срока');
                            }
                          }
                          setEditingDeadlineId(null);
                        }}
                        onOpenChange={(open) => {
                          if (!open) {
                            setEditingDeadlineId(null);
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

                return deadlineElement;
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
                      setEditingCellKey(cellKey);
                      setTimeout(() => {
                        const textarea = textareaRefs.current[cellKey];
                        if (textarea) {
                          textarea.focus();
                          // Переместить курсор в конец текста
                          textarea.selectionStart = textarea.value.length;
                          textarea.selectionEnd = textarea.value.length;
                        }
                      }, 0);
                    }
                  }}
                  onMouseEnter={() => {
                    const cellKey = `${issue.id}-${header.date}`;
                    setHoveredCellKey(cellKey);
                  }}
                  onMouseLeave={() => {
                    setHoveredCellKey(null);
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
                          handleCellChange(issue.id, header.date, e.target.value);

                          // Show autocomplete if typing a slash command
                          const cellKey = `${issue.id}-${header.date}`;
                          const commandSuggestion = getCommandSuggestions(e.target.value, e.target.selectionStart);
                          if (commandSuggestion !== null) {
                            setShowAutocomplete(true);
                            setActiveCellKey(cellKey);
                            setCursorPos(e.target.selectionStart);
                          } else {
                            setShowAutocomplete(false);
                          }
                        }}
                        onKeyDown={(e) => {
                          // If autocomplete is visible and user presses Enter, the CommandAutocomplete will handle it
                          // Otherwise, allow normal textarea behavior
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
                          handlePaste(e, issue.id, header.date);
                        }}
                        onBlur={() => {
                          const cellKey = `${issue.id}-${header.date}`;
                          handleCellBlurByKey(cellKey);
                          setTimeout(() => setShowAutocomplete(false), 200);
                          setEditingCellKey(null);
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
                          // Move cursor to end of text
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
                        const responsibles = getCellResponsibles(issue, header.date);
                        const cellKey = `${issue.id}-${header.date}`;
                        const isEditingResponsible = editingResponsibleCellKey === cellKey;
                        const statusType = getCellStatusType(issue, header.date);
                        const statusInfo = getStatusInfo(statusType);
                        const IconComponent = statusInfo.icon;

                        return (
                          <>
                            {/* Кружок со статусом в начале */}
                            {statusType && (
                              <div style={{ position: 'relative' }} data-status-menu="true">
                                <div
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setStatusMenuCellKey(statusMenuCellKey === cellKey ? null : cellKey);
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
                                      const stInfo = getStatusInfo(st);
                                      const StIcon = stInfo.icon;
                                      return (
                                        <div
                                          key={st}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleChangeStatus(issue.id, header.date, st);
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
                                    handleRemoveResponsible(issue.id, header.date, responsible.id);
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
                                  prefix={<UserOutlined />}
                                  value={responsibleSearchInput}
                                  onChange={async (e) => {
                                    const query = e.target.value;
                                    setResponsibleSearchInput(query);
                                    setSelectedResponsibleIndex(-1);

                                    if (query.trim()) {
                                      try {
                                        const response = await userAPI.search(query);
                                        // Фильтруем пользователей, которые уже добавлены
                                        const filtered = response.data.filter((u: any) =>
                                          !responsibles.find(r => r.id === u.id)
                                        );
                                        setResponsibleSearchResults(filtered);
                                      } catch (error) {
                                        console.error('Failed to search users:', error);
                                      }
                                    } else {
                                      setResponsibleSearchResults([]);
                                    }
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'ArrowDown') {
                                      e.preventDefault();
                                      setSelectedResponsibleIndex(prev =>
                                        prev < responsibleSearchResults.length - 1 ? prev + 1 : prev
                                      );
                                    } else if (e.key === 'ArrowUp') {
                                      e.preventDefault();
                                      setSelectedResponsibleIndex(prev => (prev > 0 ? prev - 1 : -1));
                                    } else if (e.key === 'Enter') {
                                      e.preventDefault();
                                      if (selectedResponsibleIndex >= 0 && selectedResponsibleIndex < responsibleSearchResults.length) {
                                        const user = responsibleSearchResults[selectedResponsibleIndex];
                                        handleSetResponsible(issue.id, header.date, {
                                          id: user.id,
                                          name: user.name,
                                          account: user.account,
                                        });
                                        setResponsibleSearchInput('');
                                        setResponsibleSearchResults([]);
                                        setSelectedResponsibleIndex(-1);
                                      }
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      setEditingResponsibleCellKey(null);
                                      setResponsibleSearchInput('');
                                      setResponsibleSearchResults([]);
                                      setSelectedResponsibleIndex(-1);
                                    }
                                  }}
                                  onBlur={() => setTimeout(() => {
                                    setEditingResponsibleCellKey(null);
                                    setResponsibleSearchInput('');
                                    setResponsibleSearchResults([]);
                                    setSelectedResponsibleIndex(-1);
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
                                        onClick={async (e) => {
                                          e.stopPropagation();
                                          try {
                                            await handleSetResponsible(issue.id, header.date, {
                                              id: user.id,
                                              name: user.name,
                                              account: user.account,
                                            });
                                            // Не закрываем поле поиска, чтобы можно было добавить еще одного
                                            setResponsibleSearchInput('');
                                            setResponsibleSearchResults([]);
                                            setSelectedResponsibleIndex(-1);
                                          } catch (error) {
                                            console.error('Error setting responsible:', error);
                                          }
                                        }}
                                        style={{
                                          padding: '8px 12px',
                                          cursor: 'pointer',
                                          borderBottom: '1px solid #f0f0f0',
                                          backgroundColor: selectedResponsibleIndex === index ? '#e6f7ff' : '#fff',
                                        }}
                                        onMouseEnter={(e) => {
                                          setSelectedResponsibleIndex(index);
                                        }}
                                        onMouseLeave={() => {
                                          setSelectedResponsibleIndex(-1);
                                        }}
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
                                    setEditingResponsibleCellKey(cellKey);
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
                                />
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
          })}
        </div>


        {/* Command Autocomplete Tooltip */}
        {showAutocomplete && activeCellKey && (
          <CommandAutocomplete
            isVisible={showAutocomplete}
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
              setActiveCellKey(null);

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

        {/* Модалка с полной историей комментариев */}
        {selectedIssue && (
          <Modal
            title={`Вопрос: ${selectedIssue.question}`}
            open={!!selectedIssue}
            onCancel={() => setSelectedIssue(null)}
            width={700}
            footer={[
              <Button key="close" onClick={() => setSelectedIssue(null)}>
                Закрыть
              </Button>,
            ]}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Панель с деталями issue */}
              <IssueDetailsPanel
                issueId={selectedIssue.id}
                dueDateStr={selectedIssue.due_date}
                onDueDateChange={(date) => {
                  setSelectedIssue({ ...selectedIssue, due_date: date });
                }}
              />

              {/* График динамики вопроса */}
              <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '16px' }}>
                <h4 style={{ marginBottom: '12px', fontWeight: 600 }}>Динамика вопроса</h4>
                <IssueChartPanel updates={selectedIssue.updates} />
              </div>

              {/* История комментариев */}
              <div style={{ borderTop: '1px solid #f0f0f0', paddingTop: '16px' }}>
                <h4 style={{ marginBottom: '12px', fontWeight: 600 }}>История комментариев</h4>
                <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
              {selectedIssue.updates.length === 0 ? (
                <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>
                  Нет комментариев
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {[...selectedIssue.updates]
                    .sort((a, b) => {
                      // Сортируем от новых к старым
                      const dateA = a.date === 'today' ? todayStr : a.date;
                      const dateB = b.date === 'today' ? todayStr : b.date;
                      return dateB.localeCompare(dateA);
                    })
                    .map((update, index) => (
                      <div
                        key={index}
                        style={{
                          padding: '12px',
                          backgroundColor: '#f5f5f5',
                          borderRadius: '4px',
                          borderLeft: `4px solid ${
                            update.statusType === 'IMPROVEMENT'
                              ? '#52c41a'
                              : update.statusType === 'DECLINE'
                              ? '#f5222d'
                              : update.statusType === 'CLOSED'
                              ? '#1890ff'
                              : '#d4380d'
                          }`,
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
                            {update.statusType || 'NORMAL'}
                          </span>
                        </div>
                        <p
                          style={{
                            margin: 0,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            color: '#333',
                            fontSize: '14px',
                            lineHeight: '1.5',
                          }}
                        >
                          {update.comment}
                        </p>
                      </div>
                    ))}
                </div>
              )}
                </div>
              </div>
            </div>
          </Modal>
        )}
            </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
