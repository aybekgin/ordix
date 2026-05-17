// SPDX-License-Identifier: AGPL-3.0-only

import { AppDataSource } from '../config/database';
import { IssueUpdate, StatusType } from '../entities/IssueUpdate';
import {
  CreateIssueUpdateDTO,
  UpdateIssueUpdateDTO,
  IssueUpdateResponseDTO,
  StatusTypeDTO,
} from '../dtos/IssueUpdateDTO';
import { IssueProject } from '../entities/IssueProject';
import { CompanyUser, CompanyRole } from '../entities/CompanyUser';
import { ProjectMember } from '../entities/ProjectMember';
import { Project } from '../entities/Project';
import { Issue } from '../entities/Issue';
import { IssueResponsible } from '../entities/IssueResponsible';

export class IssueUpdateService {
  private updateRepository = AppDataSource.getRepository(IssueUpdate);
  private responsibleRepository = AppDataSource.getRepository('IssueUpdateResponsible');
  private issueProjectRepository = AppDataSource.getRepository(IssueProject);
  private companyUserRepository = AppDataSource.getRepository(CompanyUser);
  private projectMemberRepository = AppDataSource.getRepository(ProjectMember);
  private projectRepository = AppDataSource.getRepository(Project);
  private issueRepository = AppDataSource.getRepository(Issue);
  private issueResponsibleRepository = AppDataSource.getRepository(IssueResponsible);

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
   * Создать новое обновление задачи
   * Всегда создает новое обновление (не обновляет существующие)
   * Разрешает несколько обновлений в один день
   */
  async createUpdate(
    dto: CreateIssueUpdateDTO,
  ): Promise<IssueUpdateResponseDTO> {
    // Определяем целевую дату и текущее время для НОВЫХ обновлений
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

    console.log(`[IssueUpdateService] Creating new update with target date: ${targetDateStr}`);

    // Создаем новое обновление - ВСЕГДА новое (не обновляем существующие)
    // Это позволяет иметь несколько обновлений в один день
    // @ts-ignore
    const updateData: any = {
      issue_id: dto.issue_id,
      author_id: dto.author_id,
      project_id: dto.project_id || null,
      comment: dto.comment,
      due_date: dto.due_date || null,
      created_at: targetDate,
      // For new records, default to BACKLOG if not provided
      status_type: dto.status_type || StatusType.BACKLOG,
    };

    const update = this.updateRepository.create(updateData);

    const savedUpdate = await this.updateRepository.save(update) as unknown as IssueUpdate;

    // For ROUTINE issues: auto-add responsibles from issue to update
    const issue = await this.issueRepository.findOne({
      where: { id: dto.issue_id },
    });

    if (issue && issue.issue_type === 'ROUTINE') {
      const issueResponsibles = await this.issueResponsibleRepository.find({
        where: { issue_id: dto.issue_id },
      });

      if (issueResponsibles.length === 0) {
        throw new Error('ROUTINE_NO_RESPONSIBLES');
      }

      for (const responsible of issueResponsibles) {
        await this.responsibleRepository.save({
          issue_update_id: savedUpdate.id,
          user_id: responsible.user_id,
        });
      }
    }

    // Auto-add issue to sprint on any new update (unless already shipped in past sprint)
    if (issue && !issue.is_in_sprint && !issue.completed_in_sprint) {
      issue.is_in_sprint = true;
      await this.issueRepository.save(issue);
    }

    // Reload update with responsibles
    const updatedWithResponsibles = await this.updateRepository.findOne({
      where: { id: savedUpdate.id },
      relations: ['responsibles', 'responsibles.user'],
    });

    const response = new IssueUpdateResponseDTO({
      ...(updatedWithResponsibles || savedUpdate),
      issue_is_in_sprint: issue?.is_in_sprint ?? undefined,
    });
    return response;
  }

  private formatDateForSQL(dateStr: string): string {
    // Конвертирует ДД.ММ.ГГГГ в ГГГГ-ММ-ДД для SQL
    const [day, month, year] = dateStr.split('.').map(Number);
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  /**
   * Получить все обновления issue
   */
  async getIssueUpdates(issueId: string): Promise<IssueUpdateResponseDTO[]> {
    const updates = await this.updateRepository.find({
      where: { issue_id: issueId },
      relations: ['responsibles', 'responsibles.user'],
      order: { created_at: 'DESC' },
    });

    return updates.map((u) => new IssueUpdateResponseDTO(u));
  }

  /**
   * Получить обновление issue за сегодня
   */
  async getTodayUpdate(issueId: string): Promise<IssueUpdateResponseDTO | null> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const updates = await this.updateRepository.find({
      where: { issue_id: issueId },
      relations: ['responsibles', 'responsibles.user'],
      order: { created_at: 'DESC' },
      take: 1,
    });

    if (!updates.length) {
      return null;
    }

    const update = updates[0];
    const createdDate = new Date(update.created_at);
    createdDate.setHours(0, 0, 0, 0);

    if (createdDate.getTime() === today.getTime()) {
      return new IssueUpdateResponseDTO(update);
    }

    return null;
  }

  /**
   * Обновить обновление
   */
  async updateUpdate(
    updateId: string,
    dto: UpdateIssueUpdateDTO,
  ): Promise<IssueUpdateResponseDTO | null> {
    const update = await this.updateRepository.findOne({
      where: { id: updateId },
      relations: ['responsibles', 'responsibles.user'],
    });

    if (!update) {
      return null;
    }

    if (dto.comment) {
      update.comment = dto.comment;
    }
    if (dto.status_type) {
      // @ts-ignore
      update.status_type = dto.status_type;
    }
    if (dto.due_date !== undefined) {
      update.due_date = dto.due_date || null;
    }

    const updated = await this.updateRepository.save(update);

    // Если пришел массив ответственных, обновляем связи
    if (dto.responsibles && Array.isArray(dto.responsibles)) {
      // Валидируем доступ каждого ответственного к проекту issue
      const issueId = update.issue_id;

      for (const responsible of dto.responsibles) {
        const hasAccess = await this.validateUserAccessToIssue(issueId, responsible.id);

        if (!hasAccess) {
          throw new Error(
            `User ${responsible.name} (${responsible.account}) does not have access to this issue's project. Only project members can be assigned as responsible.`
          );
        }
      }

      // Удаляем старые связи
      await this.responsibleRepository.delete({ issue_update_id: updateId });

      // Добавляем новые связи
      if (dto.responsibles.length > 0) {
        for (const responsible of dto.responsibles) {
          await this.responsibleRepository.save({
            issue_update_id: updateId,
            user_id: responsible.id,
          });
        }
      }

      // Перезагружаем обновленное обновление с новыми связями
      const reloaded = await this.updateRepository.findOne({
        where: { id: updateId },
        relations: ['responsibles', 'responsibles.user'],
      });

      if (reloaded) {
        return new IssueUpdateResponseDTO(reloaded);
      }
    }

    const response = new IssueUpdateResponseDTO(updated);
    return response;
  }

  /**
   * Удалить обновление
   */
  async deleteUpdate(updateId: string): Promise<boolean> {
    const result = await this.updateRepository.delete(updateId);
    return result.affected ? result.affected > 0 : false;
  }
}
