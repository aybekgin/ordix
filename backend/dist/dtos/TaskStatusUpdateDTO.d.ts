export declare enum StatusTypeDTO {
    IMPROVEMENT = "IMPROVEMENT",// Улучшение
    DECLINE = "DECLINE",// Снижение
    NORMAL = "NORMAL",// Обычный
    CLOSED = "CLOSED",// Закрыто
    FROZEN = "FROZEN",// Заморожено
    DONE = "DONE",// Исполнено
    REVIEW = "REVIEW",// На рассмотрение
    TEST = "TEST",// На тестировании
    PROGRESS = "PROGRESS",// В работе
    BACKLOG = "BACKLOG"
}
export declare class CreateTaskStatusUpdateDTO {
    issue_id: string;
    author_id: string;
    comment: string;
    status_type?: StatusTypeDTO;
    date?: string;
    responsible_id?: string;
    due_date?: string | null;
}
export declare class UpdateTaskStatusUpdateDTO {
    comment?: string;
    status_type?: StatusTypeDTO;
    responsible_id?: string | null;
    responsibles?: {
        id: string;
        name: string;
        account: string;
    }[];
    due_date?: string | null;
}
export declare class TaskStatusUpdateResponseDTO {
    id: string;
    issue_id: string;
    author_id: string;
    comment: string;
    status_type: StatusTypeDTO;
    date?: string;
    due_date?: string | null;
    created_at: Date;
    updated_at: Date;
    responsibles?: {
        id: string;
        name: string;
        account: string;
    }[];
    constructor(data: any);
}
//# sourceMappingURL=TaskStatusUpdateDTO.d.ts.map