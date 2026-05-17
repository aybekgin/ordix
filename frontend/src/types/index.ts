// SPDX-License-Identifier: AGPL-3.0-only

export enum StatusType {
  CLOSED = 'CLOSED',            // Закрыто
  FROZEN = 'FROZEN',            // Заморожено
  DONE = 'DONE',                // Исполнено
  REVIEW = 'REVIEW',            // На ревью
  TEST = 'TEST',                // На тесте
  PROGRESS = 'PROGRESS',        // В работе
  BACKLOG = 'BACKLOG',          // Бэклог
}

export enum IssueLinkType {
  ORIGIN = 'ORIGIN',            // Оригинальная задача (создана в этом проекте)
  ESCALATED = 'ESCALATED',      // Эскалированная задача (передана в родительский проект)
  DELEGATED = 'DELEGATED',      // Делегированная задача (передана в дочерний проект)
  SHARED = 'SHARED',            // Общая задача (работается в нескольких проектах)
}

export enum CompanyRole {
  OWNER = 'OWNER',              // Создатель компании, полные права
  ADMIN = 'ADMIN',              // Может управлять компанией, проектами, пользователями
  MEMBER = 'MEMBER',            // VIEW_PROJECTS + CREATE_PROJECT
  VIEWER = 'VIEWER',            // Только VIEW_PROJECTS
}

export enum ProjectPermission {
  OWNER = 'OWNER',              // Создатель проекта
  EDITOR = 'EDITOR',            // EDIT + CREATE_ISSUE + ADD_COMMENT
  CONTRIBUTOR = 'CONTRIBUTOR',  // CREATE_ISSUE + ADD_COMMENT
  VIEWER = 'VIEWER',            // Только просмотр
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

export interface IssueUpdate {
  id: string;
  issue_id: string;
  author_id: string;
  project_id?: string | null; // ID проекта, в котором создан апдейт
  comment: string;
  status_type: StatusType;
  created_at: Date;
  updated_at: Date;
}

export interface Company {
  id: string;
  name: string;
  slug: string;
  created_by: string;
  created_at: Date;
  updated_at: Date;
  deleted_at?: Date | null;
}

export interface CompanyUser {
  id: string;
  company_id: string;
  user_id: string;
  role: CompanyRole;
  created_at: Date;
  user?: User;
  company?: Company;
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  permission: ProjectPermission;
  created_at: Date;
  user?: User;
}

export interface Project {
  id: string;
  name: string;
  code: string;
  description: string | null;
  parent_id: string | null;
  company_id: string;  // Required for multi-tenancy isolation
  owner_id: string | null;  // ID of project owner (from ProjectMember with OWNER permission)
  owner_name: string | null;  // Name of project owner
  sprint_name?: string | null;
  sprint_goal?: string | null;
  children?: Project[];
  level?: number;
  created_at: Date;
  updated_at: Date;
}

export interface SprintRelease {
  id: string;
  project_id: string;
  company_id: string;
  name: string | null;
  goal: string | null;
  release_date: Date;
  statistics?: string | null; // Format: "completed.total" (e.g., "5.10")
  project?: Project;
}

export interface SprintIssue {
  id: string;
  sprint_release_id: string;
  issue_id: string;
  status_at_pack: StatusType;
  company_id: string;
  created_at: Date;
  // Snapshot fields (immutable copy of update at pack time)
  snapshot_comment?: string | null;
  snapshot_status_type?: string | null;
  snapshot_created_at?: string | null;
  snapshot_due_date?: string | null;
  snapshot_author_id?: string | null;
  snapshot_author_name?: string | null;
  snapshotResponsibles?: {
    id: string;
    user_id: string;
    name: string;
    account: string;
  }[];
  issue?: Issue;
  sprintRelease?: SprintRelease;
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
  project_id?: string | null; // ID проекта, в котором создан комментарий
  projectInfo?: { code: string; name: string }; // Информация о проекте
}

export interface IssueProject {
  id: string;
  issue_id: string;
  project_id: string;
  link_type: IssueLinkType;
  rank: number;
  number?: number | null;
  project_code?: string | null;
  project_name?: string | null;
  display_order?: number;
  created_at: Date;
}

export interface Issue {
  id: string;
  number?: number | null;
  question: string;
  updates: DailyUpdate[];
  due_date?: string;
  parent_id?: string | null;
  is_in_sprint?: boolean;
  isInSprint?: boolean; // Alias for is_in_sprint
  issue_type?: 'REGULAR' | 'BUG' | 'ROUTINE';
  responsibles?: { id: string; name: string; account: string }[];
  projectLinks?: IssueProject[];  // Связи с проектами
  isTemporary?: boolean;
  isNew?: boolean;
  parentIssueId?: string | null;
  created_at?: string; // ISO date string from backend
}

// Auth types for JWT
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  message: string;
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterResponse {
  message: string;
  user: User;
}
