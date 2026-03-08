"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectColumnService = void 0;
const database_1 = require("../config/database");
const ProjectColumn_1 = require("../entities/ProjectColumn");
const ProjectColumnDTO_1 = require("../dtos/ProjectColumnDTO");
class ProjectColumnService {
    constructor() {
        this.projectColumnRepository = database_1.AppDataSource.getRepository(ProjectColumn_1.ProjectColumn);
    }
    /**
     * Получить все столбцы проекта
     */
    async getColumnsByProject(projectId) {
        const columns = await this.projectColumnRepository.find({
            where: { project_id: projectId },
            order: { column_date: 'ASC' },
        });
        return columns.map((col) => new ProjectColumnDTO_1.ProjectColumnResponseDTO(col));
    }
    /**
     * Получить видимые столбцы проекта
     */
    async getVisibleColumnsByProject(projectId) {
        const columns = await this.projectColumnRepository.find({
            where: { project_id: projectId, is_visible: true },
            order: { column_date: 'ASC' },
        });
        return columns.map((col) => new ProjectColumnDTO_1.ProjectColumnResponseDTO(col));
    }
    /**
     * Создать новый столбец
     */
    async createColumn(dto) {
        // Проверяем, что дата не в будущем
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const columnDate = new Date(dto.column_date);
        if (columnDate > today) {
            throw new Error('Column date cannot be in the future');
        }
        // Проверяем, не существует ли уже такой столбец
        const existing = await this.projectColumnRepository.findOne({
            where: {
                project_id: dto.project_id,
                column_date: dto.column_date,
            },
        });
        if (existing) {
            // Если столбец существует и скрыт, делаем его видимым
            if (!existing.is_visible) {
                existing.is_visible = true;
                const updated = await this.projectColumnRepository.save(existing);
                return new ProjectColumnDTO_1.ProjectColumnResponseDTO(updated);
            }
            throw new Error('Column already exists for this date');
        }
        // Получаем максимальную позицию для сортировки
        const maxPosition = await this.projectColumnRepository
            .createQueryBuilder()
            .where('project_id = :projectId', { projectId: dto.project_id })
            .select('MAX(position)', 'max')
            .getRawOne();
        const position = (maxPosition?.max || 0) + 1;
        const column = this.projectColumnRepository.create({
            project_id: dto.project_id,
            column_date: dto.column_date,
            position,
            is_visible: true,
        });
        const saved = await this.projectColumnRepository.save(column);
        return new ProjectColumnDTO_1.ProjectColumnResponseDTO(saved);
    }
    /**
     * Обновить столбец (видимость, позицию)
     */
    async updateColumn(columnId, dto) {
        const column = await this.projectColumnRepository.findOne({
            where: { id: columnId },
        });
        if (!column) {
            return null;
        }
        if (dto.is_visible !== undefined) {
            column.is_visible = dto.is_visible;
        }
        if (dto.position !== undefined) {
            column.position = dto.position;
        }
        const updated = await this.projectColumnRepository.save(column);
        return new ProjectColumnDTO_1.ProjectColumnResponseDTO(updated);
    }
    /**
     * Удалить столбец (мягкое удаление - скрытие)
     */
    async deleteColumn(columnId) {
        const column = await this.projectColumnRepository.findOne({
            where: { id: columnId },
        });
        if (!column) {
            return false;
        }
        column.is_visible = false;
        await this.projectColumnRepository.save(column);
        return true;
    }
    /**
     * Полностью удалить столбец из БД
     */
    async hardDeleteColumn(columnId) {
        const result = await this.projectColumnRepository.delete(columnId);
        return result.affected ? result.affected > 0 : false;
    }
    /**
     * Получить или создать столбец для даты
     */
    async getOrCreateColumn(projectId, columnDate) {
        let column = await this.projectColumnRepository.findOne({
            where: { project_id: projectId, column_date: columnDate },
        });
        if (!column) {
            const dto = {
                project_id: projectId,
                column_date: columnDate,
            };
            return this.createColumn(dto);
        }
        // Если столбец скрыт, делаем его видимым
        if (!column.is_visible) {
            column.is_visible = true;
            const updated = await this.projectColumnRepository.save(column);
            return new ProjectColumnDTO_1.ProjectColumnResponseDTO(updated);
        }
        return new ProjectColumnDTO_1.ProjectColumnResponseDTO(column);
    }
}
exports.ProjectColumnService = ProjectColumnService;
//# sourceMappingURL=projectColumnService.js.map