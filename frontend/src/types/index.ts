export enum StatusType {
  CLOSED = 'CLOSED',            // Закрыто
  FROZEN = 'FROZEN',            // Заморожено
  DONE = 'DONE',                // Исполнено
  REVIEW = 'REVIEW',            // На ревью
  TEST = 'TEST',                // На тесте
  PROGRESS = 'PROGRESS',        // В работе
  BACKLOG = 'BACKLOG',          // Бэклог
}

export interface User {
  id: string;
  name: string;
  email: string;
  account: string;
  created_at?: string;
  updated_at?: string;
}

export interface CreateUserDTO {
  name: string;
  email: string;
}

export interface TaskStatusUpdate {
  id: string;
  issue_id: string;
  author_id: string;
  comment: string;
  status_type: StatusType;
  created_at: Date;
  updated_at: Date;
}

export interface Project {
  id: string;
  name: string;
  code: string;
  description: string | null;
  manager_id: string;
  parent_id: string | null;
  children?: Project[];
  level?: number;
  created_at: Date;
  updated_at: Date;
}

export interface ProjectColumn {
  id: string;
  project_id: string;
  column_date: string;
  position: number;
  is_visible: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface DailyUpdate {
  id?: string;
  date: string; // Дата в формате 'today' или 'ДД.ММ.ГГГГ' (для обратной совместимости)
  comment: string;
  highlight?: string;
  statusType?: StatusType | null;
  originalComment?: string;
  createdAt?: string; // ISO datetime от бэкенда (дата и время создания комментария)
  responsibles?: { id: string; name: string; account: string }[];
  author?: { id: string; name: string }; // Автор комментария
  due_date?: string | null; // Срок в формате YYYY-MM-DD
}

export interface Issue {
  id: string;
  number?: number | null;
  question: string;
  updates: DailyUpdate[];
  due_date?: string;
  parent_id?: string | null;
  responsibles?: { id: string; name: string; account: string }[];
  isTemporary?: boolean;
  isNew?: boolean;
  parentIssueId?: string | null;
}
