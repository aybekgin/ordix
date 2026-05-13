export class CreateIssueDTO {
  project_id!: string;
  name!: string;
  due_date?: string; // YYYY-MM-DD (optional)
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
  author_id?: string; // для создания обновления при изменении due_date
  create_status_update?: boolean; // флаг для создания IssueUpdate с due_date
  is_in_sprint?: boolean;
}

export class IssueResponseDTO {
  id!: string;
  name!: string;
  due_date?: string | null;
  assignee_id?: string;
  parent_id?: string | null;
  number?: number | null;
  is_in_sprint?: boolean;
  issue_type?: 'REGULAR' | 'BUG' | 'ROUTINE';
  created_at!: Date;
  updated_at!: Date;
  responsibles?: Array<{
    id: string;
    name: string;
    account: string;
  }>;
  projectLinks?: Array<{
    id: string;
    project_id: string;
    link_type: string;
    number: number | null;
    project_code: string | null;
    project_name: string | null;
  }>;
  updates?: Array<{
    id: string;
    comment: string;
    due_date: string | null;
    status_type: string;
    created_at: Date;
    author: {
      id: string;
      name: string;
    };
    responsibles?: Array<{
      id: string;
      name: string;
      account: string;
    }>;
  }>;
  sprintHistory?: Array<{
    sprint_id: string;
    sprint_name: string | null;
    sprint_created_at: Date;
    status_at_pack: string;
    project_name: string;
  }>;

  constructor(data: any) {
    this.id = data.id;
    this.name = data.name;
    this.due_date = data.due_date;
    this.assignee_id = data.assignee_id;
    this.parent_id = data.parent_id;
    this.number = data.number;
    this.is_in_sprint = data.is_in_sprint;
    this.issue_type = data.issue_type;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;

    // Обрабатываем массив ответственных за issue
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
      }
    }

    // Обрабатываем связи с проектами (projectLinks)
    if (data.projectLinks && Array.isArray(data.projectLinks)) {
      this.projectLinks = data.projectLinks.map((link: any) => ({
        id: link.id,
        project_id: link.project_id,
        link_type: link.link_type,
        number: link.number || null,
        project_code: link.project_code || null,
        project_name: link.project_name || null,
      }));
    }

    // Включаем updates если они были загружены, удаляя избыточные поля
    if (data.updates && Array.isArray(data.updates)) {
      this.updates = data.updates.map((update: any) => {
        // Обрабатываем массив ответственных
        let responsibles: Array<{ id: string; name: string; account: string }> = [];
        if (update.responsibles && Array.isArray(update.responsibles)) {
          // Если это массив junction таблицы (с user объектами)
          if (update.responsibles.length > 0 && update.responsibles[0].user) {
            responsibles = update.responsibles.map((r: any) => ({
              id: r.user.id,
              name: r.user.name,
              account: r.user.account,
            }));
          } else if (update.responsibles.length > 0 && update.responsibles[0].id) {
            // Если это уже готовый массив пользователей
            responsibles = update.responsibles.map((u: any) => ({
              id: u.id,
              name: u.name,
              account: u.account,
            }));
          }
        }

        return {
          id: update.id,
          comment: update.comment,
          due_date: update.due_date || null,
          status_type: update.status_type,
          created_at: update.created_at,
          author: update.author ? {
            id: update.author.id,
            name: update.author.name,
          } : undefined,
          responsibles: responsibles.length > 0 ? responsibles : undefined,
        };
      }).filter((update: any) => update.author !== undefined); // удаляем записи без author
    }

    // Обрабатываем историю спринтов
    if (data.sprintHistory && Array.isArray(data.sprintHistory)) {
      this.sprintHistory = data.sprintHistory.map((sh: any) => ({
        sprint_id: sh.sprint_id,
        sprint_name: sh.sprint_name || null,
        sprint_created_at: sh.sprint_created_at,
        status_at_pack: sh.status_at_pack,
        project_name: sh.project_name,
      }));
    }
  }
}
