import { Project } from '../entities/Project';
import { CreateProjectDTO, UpdateProjectDTO, ProjectResponseDTO } from '../dtos/ProjectDTO';
export declare class ProjectService {
    private projectRepository;
    /**
     * Создать новый проект
     */
    createProject(dto: CreateProjectDTO): Promise<ProjectResponseDTO>;
    /**
     * Получить все проекты
     */
    getAllProjects(): Promise<ProjectResponseDTO[]>;
    /**
     * Получить проект по ID
     */
    getProjectById(projectId: string): Promise<ProjectResponseDTO | null>;
    /**
     * Получить проекты менеджера
     */
    getProjectsByManager(managerId: string): Promise<ProjectResponseDTO[]>;
    /**
     * Обновить проект
     */
    updateProject(projectId: string, dto: UpdateProjectDTO): Promise<ProjectResponseDTO | null>;
    /**
     * Удалить проект
     */
    deleteProject(projectId: string): Promise<boolean>;
    /**
     * Получить полное дерево проектов с использованием рекурсивного CTE
     */
    getProjectTree(): Promise<any[]>;
    /**
     * Получить прямых дочерних проектов
     */
    getChildren(parentId: string): Promise<ProjectResponseDTO[]>;
    /**
     * Проверить, создаст ли установка parent_id циклическую зависимость
     */
    private wouldCreateCircularDependency;
    /**
     * Получить полный путь проекта (родители)
     */
    getProjectPath(projectId: string): Promise<Project[]>;
}
//# sourceMappingURL=projectService.d.ts.map