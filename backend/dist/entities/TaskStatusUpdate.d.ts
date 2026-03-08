import { Issue } from './Issue';
import { User } from './User';
import { TaskStatusUpdateResponsible } from './TaskStatusUpdateResponsible';
export declare enum StatusType {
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
export declare class TaskStatusUpdate {
    id: string;
    issue_id: string;
    author_id: string;
    comment: string;
    due_date: string | null;
    status_type: StatusType | null;
    issue: Issue;
    author: User;
    responsibles?: TaskStatusUpdateResponsible[];
    created_at: Date;
    updated_at: Date;
}
//# sourceMappingURL=TaskStatusUpdate.d.ts.map