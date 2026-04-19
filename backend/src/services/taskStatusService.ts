import { AppDataSource } from '../config/database';
import { TaskStatusUpdate, StatusType } from '../entities/TaskStatusUpdate';
import {
  CreateTaskStatusUpdateDTO,
  UpdateTaskStatusUpdateDTO,
  TaskStatusUpdateResponseDTO,
  StatusTypeDTO,
} from '../dtos/TaskStatusUpdateDTO';
import { IssueProject } from '../entities/IssueProject';
import { CompanyUser, CompanyRole } from '../entities/CompanyUser';
import { ProjectMember } from '../entities/ProjectMember';
import { Project } from '../entities/Project';

export class TaskStatusService {
  private statusRepository = AppDataSource.getRepository(TaskStatusUpdate);
  private responsibleRepository = AppDataSource.getRepository('TaskStatusUpdateResponsible');
  private issueProjectRepository = AppDataSource.getRepository(IssueProject);
  private companyUserRepository = AppDataSource.getRepository(CompanyUser);
  private projectMemberRepository = AppDataSource.getRepository(ProjectMember);
  private projectRepository = AppDataSource.getRepository(Project);

  /**
   * Проверяет, имеет ли пользователь доступ к проекту issue
   * Используется для валидации ответственных
   */
  private async validateUserAccessToIssue(issueId: string, userId: string): Promise<boolean> {
    // Получаем проекты, к которым привязан issue
    const issueProjects = await this.issueProjectRepository.find({
      where: { issue_id: issueId },
    });

    if (issueProjects.length === 0) {
      return false;
    }

    // Проверяем доступ пользователя хотя бы к одному из проектов
    for (const issueProject of issueProjects) {
      const projectId = issueProject.project_id;

      // Получаем проект с company_id
      const project = await this.projectRepository.findOne({
        where: { id: projectId },
      });

      if (!project || !project.company_id) {
        continue;
      }

      // Проверяем членство в компании
      const companyUser = await this.companyUserRepository.findOne({
        where: {
          company_id: project.company_id,
          user_id: userId,
        },
      });

      if (companyUser) {
        // Если пользователь OWNER/ADMIN компании - имеет доступ
        if (companyUser.role === CompanyRole.OWNER || companyUser.role === CompanyRole.ADMIN) {
          return true;
        }

        // Если MEMBER/VIEWER - проверяем членство в проекте
        const projectMember = await this.projectMemberRepository.findOne({
          where: {
            project_id: projectId,
            user_id: userId,
          },
        });

        if (projectMember) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Создать новый статус задачи
   * Всегда создает новый комментарий (не обновляет существующие)
   * Разрешает несколько комментариев в один день
   */
  async createTaskStatus(
    dto: CreateTaskStatusUpdateDTO,
  ): Promise<TaskStatusUpdateResponseDTO> {
    // Определяем целевую дату и текущее время для НОВЫХ комментариев
    let targetDate = new Date();
    let targetDateStr = '';

    if (dto.date) {
      // Проверяем, это ISO datetime или просто дата (ДД.ММ.ГГГГ)
      const isISOFormat = dto.date.includes('T');

      if (isISOFormat) {
        // Это ISO datetime - используем его как есть
        targetDate = new Date(dto.date);
        const day = String(targetDate.getUTCDate()).padStart(2, '0');
        const month = String(targetDate.getUTCMonth() + 1).padStart(2, '0');
        const year = targetDate.getUTCFullYear();
        targetDateStr = `${day}.${month}.${year}`;
      } else {
        // Это дата в формате ДД.ММ.ГГГГ - устанавливаем время в начало дня
        const [day, month, year] = dto.date.split('.').map(Number);
        const utcDate = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
        targetDate.setUTCFullYear(utcDate.getUTCFullYear());
        targetDate.setUTCMonth(utcDate.getUTCMonth());
        targetDate.setUTCDate(utcDate.getUTCDate());
        targetDateStr = dto.date;
      }
    } else {
      // Дата не передана - используем текущее время
      const day = String(targetDate.getUTCDate()).padStart(2, '0');
      const month = String(targetDate.getUTCMonth() + 1).padStart(2, '0');
      const year = targetDate.getUTCFullYear();
      targetDateStr = `${day}.${month}.${year}`;
    }

    console.log(`[TaskStatusService] Creating new status with target date: ${targetDateStr}`);

    // Создаем новый статус - ВСЕГДА новый (не обновляем существующие)
    // Это позволяет иметь несколько комментариев в один день
    // @ts-ignore
    const statusData: any = {
      issue_id: dto.issue_id,
      author_id: dto.author_id,
      comment: dto.comment,
      due_date: dto.due_date || null,
      created_at: targetDate,
      // For new records, default to BACKLOG if not provided
      status_type: dto.status_type || StatusType.BACKLOG,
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
      // Валидируем доступ каждого ответственного к проекту issue
      const issueId = status.issue_id;

      for (const responsible of dto.responsibles) {
        const hasAccess = await this.validateUserAccessToIssue(issueId, responsible.id);

        if (!hasAccess) {
          throw new Error(
            `User ${responsible.name} (${responsible.account}) does not have access to this issue's project. Only project members can be assigned as responsible.`
          );
        }
      }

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
