import { CreateIssueDTO, UpdateIssueDTO, IssueResponseDTO } from '../dtos/IssueDTO';
export declare class IssueService {
    private issueRepository;
    private issueProjectRepository;
    private taskStatusRepository;
    /**
     * Создать новый issue
     * Номер автоматически генерируется триггером БД при INSERT
     */
    createIssue(dto: CreateIssueDTO): Promise<IssueResponseDTO>;
    /**
     * Получить все issues
     */
    getAllIssues(): Promise<IssueResponseDTO[]>;
    /**
     * Получить issue по ID
     */
    getIssueById(issueId: string): Promise<IssueResponseDTO | null>;
    /**
     * Получить issues проекта
     */
    getIssuesByProject(projectId: string): Promise<IssueResponseDTO[]>;
    /**
     * Получить issues исполнителя
     */
    getIssuesByAssignee(assigneeId: string): Promise<IssueResponseDTO[]>;
    /**
     * Обновить issue
     */
    updateIssue(issueId: string, dto: UpdateIssueDTO): Promise<IssueResponseDTO | null>;
    /**
     * Удалить issue
     */
    deleteIssue(issueId: string): Promise<boolean>;
    /**
     * Получить вложенные задачи по ID родителя
     */
    getChildrenIssues(parentId: string): Promise<IssueResponseDTO[]>;
    /**
     * Получить задачу со всеми её потомками (рекурсивно)
     */
    getIssueWithHierarchy(issueId: string): Promise<any | null>;
    /**
     * Получить только задачи верхнего уровня проекта (без родителей)
     */
    getRootIssuesByProject(projectId: string): Promise<IssueResponseDTO[]>;
    /**
     * Получить issues проекта с их дневными обновлениями
     */
    getIssuesByProjectWithUpdates(projectId: string): Promise<any[]>;
    /**
     * Обновить порядок отображения issues в проекте (BIGINT rank-based)
     */
    updateIssueOrder(projectId: string, issueId: string, newPosition: number): Promise<void>;
}
//# sourceMappingURL=issueService.d.ts.map