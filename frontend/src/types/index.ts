export enum StatusType {
  IMPROVEMENT = 'IMPROVEMENT',  // Улучшение
  DECLINE = 'DECLINE',          // Снижение
  NORMAL = 'NORMAL',            // Обычный
  CLOSED = 'CLOSED',            // Закрыто
  FROZEN = 'FROZEN',            // Заморожено
  DONE = 'DONE',                // Исполнено
  REVIEW = 'REVIEW',            // На рассмотрение
  TEST = 'TEST',                // На тестировании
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
