import { CreateProjectColumnDTO, UpdateProjectColumnDTO, ProjectColumnResponseDTO } from '../dtos/ProjectColumnDTO';
export declare class ProjectColumnService {
    private projectColumnRepository;
    /**
     * Получить все столбцы проекта
     */
    getColumnsByProject(projectId: string): Promise<ProjectColumnResponseDTO[]>;
    /**
     * Получить видимые столбцы проекта
     */
    getVisibleColumnsByProject(projectId: string): Promise<ProjectColumnResponseDTO[]>;
    /**
     * Создать новый столбец
     */
    createColumn(dto: CreateProjectColumnDTO): Promise<ProjectColumnResponseDTO>;
    /**
     * Обновить столбец (видимость, позицию)
     */
    updateColumn(columnId: string, dto: UpdateProjectColumnDTO): Promise<ProjectColumnResponseDTO | null>;
    /**
     * Удалить столбец (мягкое удаление - скрытие)
     */
    deleteColumn(columnId: string): Promise<boolean>;
    /**
     * Полностью удалить столбец из БД
     */
    hardDeleteColumn(columnId: string): Promise<boolean>;
    /**
     * Получить или создать столбец для даты
     */
    getOrCreateColumn(projectId: string, columnDate: string): Promise<ProjectColumnResponseDTO>;
}
//# sourceMappingURL=projectColumnService.d.ts.map