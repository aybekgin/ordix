export class CreateIssueDTO {
  project_id!: string;
  name!: string;
  due_date!: string; // YYYY-MM-DD
  assignee_id?: string;
  parent_id?: string; // UUID родительской задачи для поддержки иерархии
  insert_after_id?: string; // ID вопроса ПОСЛЕ которого вставляем
  insert_before_id?: string; // ID вопроса ПЕРЕД которым вставляем (если оба не указаны, добавляем в конец)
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
  statusUpdates?: Array<{
    id: string;
    issue_id: string;
    author_id: string;
    comment: string;
    due_date: string | null;
    status_type: string;
    created_at: Date;
    updated_at: Date;
    author: {
      id: string;
      name: string;
    };
  }>;

  constructor(data: any) {
    this.id = data.id;
    this.name = data.name;
    this.due_date = data.due_date;
    this.assignee_id = data.assignee_id;
    this.parent_id = data.parent_id;
    this.number = data.number;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;

    // Включаем statusUpdates если они были загружены, удаляя избыточные поля
    if (data.statusUpdates && Array.isArray(data.statusUpdates)) {
      this.statusUpdates = data.statusUpdates.map((update: any) => ({
        id: update.id,
        issue_id: update.issue_id,
        author_id: update.author_id,
        comment: update.comment,
        due_date: update.due_date || null,
        status_type: update.status_type,
        created_at: update.created_at,
        updated_at: update.updated_at,
        author: update.author ? {
          id: update.author.id,
          name: update.author.name,
        } : undefined,
      })).filter((update: any) => update.author !== undefined); // удаляем записи без author
    }
  }
}
