// SPDX-License-Identifier: AGPL-3.0-only

export enum StatusTypeDTO {
  CLOSED = 'CLOSED',            // Закрыто
  FROZEN = 'FROZEN',            // Заморожено
  DONE = 'DONE',                // Исполнено
  REVIEW = 'REVIEW',            // На ревью
  TEST = 'TEST',                // На тесте
  PROGRESS = 'PROGRESS',        // В работе
  BACKLOG = 'BACKLOG',          // Бэклог
}

export class CreateIssueUpdateDTO {
  issue_id!: string;
  author_id!: string;
  project_id?: string | null; // ID проекта, в котором создан апдейт
  comment!: string;
  status_type?: StatusTypeDTO; // опциональный статус - оставляется без изменения если не предоставлен
  date?: string; // опциональная дата в формате ДД.ММ.ГГГГ
  responsible_id?: string; // опциональный ID ответственного
  due_date?: string | null; // опциональный срок в формате YYYY-MM-DD (не обязательный)
}

export class UpdateIssueUpdateDTO {
  comment?: string;
  status_type?: StatusTypeDTO;
  responsible_id?: string | null; // может быть null для удаления ответственного
  responsibles?: { id: string; name: string; account: string }[]; // массив ответственных
  due_date?: string | null; // опциональный срок в формате YYYY-MM-DD
}

export class IssueUpdateResponseDTO {
  id!: string;
  issue_id!: string;
  author_id!: string;
  project_id?: string | null; // ID проекта, в котором создан апдейт
  projectInfo?: { code: string; name: string } | null; // Информация о проекте
  comment!: string;
  status_type!: StatusTypeDTO;
  due_date?: string | null; // срок в формате YYYY-MM-DD
  created_at!: Date;
  updated_at!: Date;
  responsibles?: { id: string; name: string; account: string }[];
  issue_is_in_sprint?: boolean; // Текущее значение is_in_sprint у issue (после возможного авто-добавления)

  constructor(data: any) {
    this.id = data.id;
    this.issue_id = data.issue_id;
    this.author_id = data.author_id;
    this.project_id = data.project_id || null;
    this.issue_is_in_sprint = data.issue_is_in_sprint;

    // Добавляем информацию о проекте если есть
    if (data.project) {
      this.projectInfo = {
        code: data.project.code,
        name: data.project.name,
      };
    } else {
      this.projectInfo = null;
    }

    this.comment = data.comment;
    this.status_type = data.status_type;
    this.due_date = data.due_date || null;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;

    // Инициализируем массив ответственных из relationship
    if (data.responsibles && Array.isArray(data.responsibles)) {
      // Если это массив junction таблицы (с user объектами)
      if (data.responsibles.length > 0 && data.responsibles[0].user) {
        this.responsibles = data.responsibles.map((r: any) => ({
          id: r.user.id,
          name: r.user.name,
          account: r.user.account,
        }));
      } else if (data.responsibles.length > 0 && data.responsibles[0].id) {
        // Если это уже готовый массив пользователей
        this.responsibles = data.responsibles.map((u: any) => ({
          id: u.id,
          name: u.name,
          account: u.account,
        }));
      } else {
        this.responsibles = [];
      }
    } else {
      this.responsibles = [];
    }
  }
}
