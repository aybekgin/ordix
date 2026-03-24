export class CreateIssueDTO {
  project_id!: string;
  name!: string;
  due_date!: string; // YYYY-MM-DD
  assignee_id?: string;
  parent_id?: string; // UUID родительской задачи для поддержки иерархии
  insert_after_id?: string; // ID вопроса ДО которого вставляем (если не указан, добавляем в конец)
}

export class UpdateIssueDTO {
  name?: string;
  due_date?: string;
  assignee_id?: string;
  parent_id?: string | null; // null удалит связь с родителем
  author_id?: string; // для создания комментария при обновлении due_date
  create_status_update?: boolean; // флаг для создания TaskStatusUpdate с due_date
}

export class IssueResponseDTO {
  id!: string;
  name!: string;
  due_date!: string;
  assignee_id?: string;
  parent_id?: string | null;
  number?: number | null;
  created_at!: Date;
  updated_at!: Date;

  constructor(data: any) {
    this.id = data.id;
    this.name = data.name;
    this.due_date = data.due_date;
    this.assignee_id = data.assignee_id;
    this.parent_id = data.parent_id;
    this.number = data.number;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }
}
