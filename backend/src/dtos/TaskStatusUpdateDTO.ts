export enum StatusTypeDTO {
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

export class CreateTaskStatusUpdateDTO {
  issue_id!: string;
  author_id!: string;
  comment!: string;
  status_type?: StatusTypeDTO; // опциональный статус - оставляется без изменения если не предоставлен
  date?: string; // опциональная дата в формате ДД.ММ.ГГГГ
  responsible_id?: string; // опциональный ID ответственного
  due_date?: string | null; // опциональный срок в формате YYYY-MM-DD (не обязательный)
}

export class UpdateTaskStatusUpdateDTO {
  comment?: string;
  status_type?: StatusTypeDTO;
  responsible_id?: string | null; // может быть null для удаления ответственного
  responsibles?: { id: string; name: string; account: string }[]; // массив ответственных
  due_date?: string | null; // опциональный срок в формате YYYY-MM-DD
}

export class TaskStatusUpdateResponseDTO {
  id!: string;
  issue_id!: string;
  author_id!: string;
  comment!: string;
  status_type!: StatusTypeDTO;
  date?: string; // дата в формате ДД.ММ.ГГГГ
  due_date?: string | null; // срок в формате YYYY-MM-DD
  created_at!: Date;
  updated_at!: Date;
  responsibles?: { id: string; name: string; account: string }[];

  constructor(data: any) {
    this.id = data.id;
    this.issue_id = data.issue_id;
    this.author_id = data.author_id;
    this.comment = data.comment;
    this.status_type = data.status_type;
    this.due_date = data.due_date || null;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;

    // Преобразуем дату из created_at в формат ДД.ММ.ГГГГ
    const createdDate = new Date(data.created_at);
    const day = String(createdDate.getDate()).padStart(2, '0');
    const month = String(createdDate.getMonth() + 1).padStart(2, '0');
    const year = createdDate.getFullYear();
    this.date = `${day}.${month}.${year}`;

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
