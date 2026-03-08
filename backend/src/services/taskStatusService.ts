import { AppDataSource } from '../config/database';
import { TaskStatusUpdate, StatusType } from '../entities/TaskStatusUpdate';
import {
  CreateTaskStatusUpdateDTO,
  UpdateTaskStatusUpdateDTO,
  TaskStatusUpdateResponseDTO,
  StatusTypeDTO,
} from '../dtos/TaskStatusUpdateDTO';

export class TaskStatusService {
  private statusRepository = AppDataSource.getRepository(TaskStatusUpdate);
  private responsibleRepository = AppDataSource.getRepository('TaskStatusUpdateResponsible');

  /**
   * Добавить или обновить статус задачи за день
   * Если за сегодня уже есть статус, обновляем его
   */
  async createOrUpdateTaskStatus(
    dto: CreateTaskStatusUpdateDTO,
  ): Promise<TaskStatusUpdateResponseDTO> {
    // Определяем целевую дату
    let targetDate = new Date();
    let targetDateStr = '';

    if (dto.date) {
      const [day, month, year] = dto.date.split('.').map(Number);
      targetDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
      targetDateStr = dto.date;
    } else {
      const day = String(targetDate.getUTCDate()).padStart(2, '0');
      const month = String(targetDate.getUTCMonth() + 1).padStart(2, '0');
      const year = targetDate.getUTCFullYear();
      targetDateStr = `${day}.${month}.${year}`;
    }

    console.log(`[TaskStatusService] Target date: ${targetDateStr}`);

    // Ищем существующий статус ДЛЯ ЭТОЙ ДАТЫ
    const existingStatus = await this.statusRepository.createQueryBuilder('tsu')
      .leftJoinAndSelect('tsu.responsibles', 'responsibles')
      .leftJoinAndSelect('responsibles.user', 'user')
      .where('tsu.issue_id = :issue_id', { issue_id: dto.issue_id })
      .andWhere('DATE(tsu.created_at) = :targetDate', {
        targetDate: this.formatDateForSQL(targetDateStr),
      })
      .orderBy('tsu.created_at', 'DESC')
      .getOne();

    if (existingStatus) {
      console.log(`[TaskStatusService] Found existing status for this date, updating it`);
      existingStatus.comment = dto.comment;
      // Only update status_type if it was explicitly provided
      if (dto.status_type !== undefined) {
        // @ts-ignore
        existingStatus.status_type = dto.status_type;
      }
      // If status_type is not provided, keep the existing status unchanged
      existingStatus.author_id = dto.author_id;
      if (dto.due_date !== undefined) {
        existingStatus.due_date = dto.due_date || null;
      }

      const updated = await this.statusRepository.save(existingStatus);
      return new TaskStatusUpdateResponseDTO(updated);
    }

    // Создаем новый статус, если нет существующего для этой даты
    console.log(`[TaskStatusService] No existing status for this date, creating new one`);

    // @ts-ignore
    const statusData: any = {
      issue_id: dto.issue_id,
      author_id: dto.author_id,
      comment: dto.comment,
      due_date: dto.due_date || null,
      created_at: targetDate,
      // For new records, default to NORMAL if not provided
      status_type: dto.status_type || StatusType.NORMAL,
    };

    const status = this.statusRepository.create(statusData);

    const savedStatus = await this.statusRepository.save(status);
    const response = new TaskStatusUpdateResponseDTO(savedStatus);
    return response;
  }

  private formatDateForSQL(dateStr: string): string {
    // Конвертирует ДД.ММ.ГГГГ в ГГГГ-ММ-ДД для SQL
    const [day, month, year] = dateStr.split('.').map(Number);
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  /**
   * Получить все статусы issue
   */
  async getIssueStatusHistory(issueId: string): Promise<TaskStatusUpdateResponseDTO[]> {
    const statuses = await this.statusRepository.find({
      where: { issue_id: issueId },
      relations: ['responsibles', 'responsibles.user'],
      order: { created_at: 'DESC' },
    });

    return statuses.map((s) => new TaskStatusUpdateResponseDTO(s));
  }

  /**
   * Получить статус issue за сегодня
   */
  async getTodayIssueStatus(issueId: string): Promise<TaskStatusUpdateResponseDTO | null> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const statuses = await this.statusRepository.find({
      where: { issue_id: issueId },
      relations: ['responsibles', 'responsibles.user'],
      order: { created_at: 'DESC' },
      take: 1,
    });

    if (!statuses.length) {
      return null;
    }

    const status = statuses[0];
    const createdDate = new Date(status.created_at);
    createdDate.setHours(0, 0, 0, 0);

    if (createdDate.getTime() === today.getTime()) {
      return new TaskStatusUpdateResponseDTO(status);
    }

    return null;
  }

  /**
   * Обновить статус
   */
  async updateTaskStatus(
    statusId: string,
    dto: UpdateTaskStatusUpdateDTO,
  ): Promise<TaskStatusUpdateResponseDTO | null> {
    const status = await this.statusRepository.findOne({
      where: { id: statusId },
      relations: ['responsibles', 'responsibles.user'],
    });

    if (!status) {
      return null;
    }

    if (dto.comment) {
      status.comment = dto.comment;
    }
    if (dto.status_type) {
      // @ts-ignore
      status.status_type = dto.status_type;
    }
    if (dto.due_date !== undefined) {
      status.due_date = dto.due_date || null;
    }

    const updated = await this.statusRepository.save(status);

    // Если пришел массив ответственных, обновляем связи
    if (dto.responsibles && Array.isArray(dto.responsibles)) {
      // Удаляем старые связи
      await this.responsibleRepository.delete({ task_status_update_id: statusId });

      // Добавляем новые связи
      if (dto.responsibles.length > 0) {
        for (const responsible of dto.responsibles) {
          await this.responsibleRepository.save({
            task_status_update_id: statusId,
            user_id: responsible.id,
          });
        }
      }

      // Перезагружаем обновленный статус с новыми связями
      const reloaded = await this.statusRepository.findOne({
        where: { id: statusId },
        relations: ['responsibles', 'responsibles.user'],
      });

      if (reloaded) {
        return new TaskStatusUpdateResponseDTO(reloaded);
      }
    }

    const response = new TaskStatusUpdateResponseDTO(updated);
    return response;
  }

  /**
   * Удалить статус
   */
  async deleteTaskStatus(statusId: string): Promise<boolean> {
    const result = await this.statusRepository.delete(statusId);
    return result.affected ? result.affected > 0 : false;
  }
}
