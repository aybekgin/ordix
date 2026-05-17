// SPDX-License-Identifier: AGPL-3.0-only

import { AppDataSource } from '../config/database';
import { ProjectColumn } from '../entities/ProjectColumn';
import { CreateProjectColumnDTO, UpdateProjectColumnDTO, ProjectColumnResponseDTO } from '../dtos/ProjectColumnDTO';

export class ProjectColumnService {
  private projectColumnRepository = AppDataSource.getRepository(ProjectColumn);

  /**
   * Получить все столбцы проекта
   */
  async getColumnsByProject(projectId: string): Promise<ProjectColumnResponseDTO[]> {
    const columns = await this.projectColumnRepository.find({
      where: { project_id: projectId },
      order: { column_date: 'ASC' },
    });

    return columns.map((col) => new ProjectColumnResponseDTO(col));
  }

  /**
   * Получить видимые столбцы проекта
   */
  async getVisibleColumnsByProject(projectId: string): Promise<ProjectColumnResponseDTO[]> {
    const columns = await this.projectColumnRepository.find({
      where: { project_id: projectId, is_visible: true },
      order: { column_date: 'ASC' },
    });

    return columns.map((col) => new ProjectColumnResponseDTO(col));
  }

  /**
   * Создать новый столбец
   */
  async createColumn(dto: CreateProjectColumnDTO): Promise<ProjectColumnResponseDTO> {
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
        return new ProjectColumnResponseDTO(updated);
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
    return new ProjectColumnResponseDTO(saved);
  }

  /**
   * Обновить столбец (видимость, позицию)
   */
  async updateColumn(columnId: string, dto: UpdateProjectColumnDTO): Promise<ProjectColumnResponseDTO | null> {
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
    return new ProjectColumnResponseDTO(updated);
  }

  /**
   * Удалить столбец (мягкое удаление - скрытие)
   */
  async deleteColumn(columnId: string): Promise<boolean> {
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
  async hardDeleteColumn(columnId: string): Promise<boolean> {
    const result = await this.projectColumnRepository.delete(columnId);
    return result.affected ? result.affected > 0 : false;
  }

  /**
   * Получить или создать столбец для даты
   */
  async getOrCreateColumn(projectId: string, columnDate: string): Promise<ProjectColumnResponseDTO> {
    const column = await this.projectColumnRepository.findOne({
      where: { project_id: projectId, column_date: columnDate },
    });

    if (!column) {
      const dto: CreateProjectColumnDTO = {
        project_id: projectId,
        column_date: columnDate,
      };
      return this.createColumn(dto);
    }

    // Если столбец скрыт, делаем его видимым
    if (!column.is_visible) {
      column.is_visible = true;
      const updated = await this.projectColumnRepository.save(column);
      return new ProjectColumnResponseDTO(updated);
    }

    return new ProjectColumnResponseDTO(column);
  }
}
