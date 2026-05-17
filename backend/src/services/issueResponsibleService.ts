// SPDX-License-Identifier: AGPL-3.0-only

import { AppDataSource } from '../config/database';
import { IssueResponsible } from '../entities/IssueResponsible';
import { User } from '../entities/User';
import { IssueProject } from '../entities/IssueProject';
import { CompanyUser, CompanyRole } from '../entities/CompanyUser';
import { ProjectMember } from '../entities/ProjectMember';
import { Project } from '../entities/Project';

export class IssueResponsibleService {
  private responsibleRepository = AppDataSource.getRepository(IssueResponsible);
  private userRepository = AppDataSource.getRepository(User);
  private issueProjectRepository = AppDataSource.getRepository(IssueProject);
  private companyUserRepository = AppDataSource.getRepository(CompanyUser);
  private projectMemberRepository = AppDataSource.getRepository(ProjectMember);
  private projectRepository = AppDataSource.getRepository(Project);

  /**
   * Добавить пользователя в ответственные за issue
   * Проверяет, что пользователь имеет доступ к проекту issue
   */
  async addResponsible(issueId: string, userId: string): Promise<IssueResponsible> {
    // Проверяем, что пользователь существует
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Получаем проекты, к которым привязан issue
    const issueProjects = await this.issueProjectRepository.find({
      where: { issue_id: issueId },
    });

    if (issueProjects.length === 0) {
      throw new Error('Issue is not linked to any project');
    }

    // Проверяем доступ пользователя хотя бы к одному из проектов
    let hasAccess = false;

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
          hasAccess = true;
          break;
        }

        // Если MEMBER/VIEWER - проверяем членство в проекте
        const projectMember = await this.projectMemberRepository.findOne({
          where: {
            project_id: projectId,
            user_id: userId,
          },
        });

        if (projectMember) {
          hasAccess = true;
          break;
        }
      }
    }

    if (!hasAccess) {
      throw new Error('User does not have access to this issue\'s project. Only project members can be assigned as responsible.');
    }

    // Проверяем, не добавлен ли уже этот пользователь
    const existing = await this.responsibleRepository.findOne({
      where: {
        issue_id: issueId,
        user_id: userId,
      },
    });

    if (existing) {
      // Пользователь уже ответственный - возвращаем существующую запись
      return existing;
    }

    const responsible = this.responsibleRepository.create({
      issue_id: issueId,
      user_id: userId,
    });

    return await this.responsibleRepository.save(responsible);
  }

  /**
   * Получить список ответственных за issue
   */
  async getResponsibles(issueId: string): Promise<User[]> {
    const responsibles = await this.responsibleRepository.find({
      where: { issue_id: issueId },
      relations: ['user'],
    });

    return responsibles.map((r) => r.user);
  }

  /**
   * Удалить пользователя из ответственных
   */
  async removeResponsible(issueId: string, userId: string): Promise<boolean> {
    const result = await this.responsibleRepository.delete({
      issue_id: issueId,
      user_id: userId,
    });

    return result.affected! > 0;
  }
}
