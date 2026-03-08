import { CreateTaskStatusUpdateDTO, UpdateTaskStatusUpdateDTO, TaskStatusUpdateResponseDTO } from '../dtos/TaskStatusUpdateDTO';
export declare class TaskStatusService {
    private statusRepository;
    private responsibleRepository;
    /**
     * Добавить или обновить статус задачи за день
     * Если за сегодня уже есть статус, обновляем его
     */
    createOrUpdateTaskStatus(dto: CreateTaskStatusUpdateDTO): Promise<TaskStatusUpdateResponseDTO>;
    private formatDateForSQL;
    /**
     * Получить все статусы issue
     */
    getIssueStatusHistory(issueId: string): Promise<TaskStatusUpdateResponseDTO[]>;
    /**
     * Получить статус issue за сегодня
     */
    getTodayIssueStatus(issueId: string): Promise<TaskStatusUpdateResponseDTO | null>;
    /**
     * Обновить статус
     */
    updateTaskStatus(statusId: string, dto: UpdateTaskStatusUpdateDTO): Promise<TaskStatusUpdateResponseDTO | null>;
    /**
     * Удалить статус
     */
    deleteTaskStatus(statusId: string): Promise<boolean>;
}
//# sourceMappingURL=taskStatusService.d.ts.map