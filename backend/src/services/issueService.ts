import { AppDataSource } from '../config/database';
import { Issue } from '../entities/Issue';
import { IssueProject, IssueLinkType } from '../entities/IssueProject';
import { IssueUpdate, StatusType } from '../entities/IssueUpdate';
import { CreateIssueDTO, UpdateIssueDTO, IssueResponseDTO } from '../dtos/IssueDTO';
import { generateUniqueProjectCode } from '../utils/projectCodeGenerator';

export class IssueService {
  private issueRepository = AppDataSource.getRepository(Issue);
  private issueProjectRepository = AppDataSource.getRepository(IssueProject);
  private issueUpdateRepository = AppDataSource.getRepository(IssueUpdate);

  /**
   * Создать новый issue
   * Номер автоматически генерируется триггером БД при INSERT
   */
  async createIssue(dto: CreateIssueDTO): Promise<IssueResponseDTO> {
    // Валидация parent_id при создании
    if (dto.parent_id) {
      const parentIssue = await this.issueRepository.findOne({
        where: { id: dto.parent_id },
      });

      if (!parentIssue) {
        throw new Error('Parent issue not found');
      }
    }

    const issue = this.issueRepository.create({
      name: dto.name,
      due_date: dto.due_date || null,
      assignee_id: dto.assignee_id || null,
      parent_id: dto.parent_id || null,
      // number будет установлен триггером БД, не передаём его
    });

    const savedIssue = await this.issueRepository.save(issue);

    // Создаем связь issue-project с типом ORIGIN
    if (dto.project_id) {
      let rank: number;

      // Если указан ID вопроса, перед которым вставляем
      if (dto.insert_before_id) {
        // Получаем вопрос, перед которым вставляем
        const issueBeforeProject = await this.issueProjectRepository.findOne({
          where: {
            issue_id: dto.insert_before_id,
            project_id: dto.project_id,
          },
        });

        if (issueBeforeProject) {
          // Получаем вопрос, который находится перед issueBeforeProject
          const issuePrevProject = await this.issueProjectRepository
            .createQueryBuilder('ip')
            .where('ip.project_id = :project_id', { project_id: dto.project_id })
            .andWhere('ip.rank < :rank', { rank: issueBeforeProject.rank })
            .orderBy('ip.rank', 'DESC')
            .take(1)
            .getOne();

          const rankBefore = issueBeforeProject.rank;

          if (issuePrevProject) {
            // Есть вопрос до - вставляем между ними
            const rankAfter = issuePrevProject.rank;
            const rankBeforeBigInt = typeof rankBefore === 'bigint' ? rankBefore : BigInt(rankBefore as any);
            const rankAfterBigInt = typeof rankAfter === 'bigint' ? rankAfter : BigInt(rankAfter as any);

            rank = Number((rankAfterBigInt + rankBeforeBigInt) / BigInt(2));
          } else {
            // Нет вопроса до - добавляем в начало
            const rankBeforeBigInt = typeof rankBefore === 'bigint' ? rankBefore : BigInt(rankBefore as any);
            rank = Number(rankBeforeBigInt / BigInt(2));
          }
        } else {
          // Вопрос не найден, добавляем в конец
          const maxRankResult = await this.issueProjectRepository
            .createQueryBuilder('ip')
            .select('MAX(ip.rank)', 'max_rank')
            .where('ip.project_id = :project_id', { project_id: dto.project_id })
            .getRawOne();

          const maxRank = maxRankResult?.max_rank ?? 0;
          const maxRankBigInt = typeof maxRank === 'bigint' ? maxRank : BigInt(maxRank as any);

          rank = Number(maxRankBigInt + BigInt(1000000000));
        }
      } else if (dto.insert_after_id) {
        // Получаем вопрос, после которого вставляем
        const issueAfterProject = await this.issueProjectRepository.findOne({
          where: {
            issue_id: dto.insert_after_id,
            project_id: dto.project_id,
          },
        });

        if (issueAfterProject) {
          // Получаем вопрос, который находится после issueAfterProject
          const issueNextProject = await this.issueProjectRepository
            .createQueryBuilder('ip')
            .where('ip.project_id = :project_id', { project_id: dto.project_id })
            .andWhere('ip.rank > :rank', { rank: issueAfterProject.rank })
            .orderBy('ip.rank', 'ASC')
            .take(1)
            .getOne();

          const rankAfter = issueAfterProject.rank;
          let rankBefore: bigint;

          if (issueNextProject) {
            // Есть вопрос после - вставляем между ними
            rankBefore = typeof rankAfter === 'bigint' ? rankAfter : BigInt(rankAfter as any);
            const rankBeforeBigInt = typeof issueNextProject.rank === 'bigint'
              ? issueNextProject.rank
              : BigInt(issueNextProject.rank as any);

            rank = Number((rankBefore + rankBeforeBigInt) / BigInt(2));
          } else {
            // Нет вопроса после - добавляем в конец
            const rankAfterBigInt = typeof rankAfter === 'bigint' ? rankAfter : BigInt(rankAfter as any);
            rank = Number(rankAfterBigInt + BigInt(1000000000));
          }
        } else {
          // Вопрос не найден, добавляем в конец
          const maxRankResult = await this.issueProjectRepository
            .createQueryBuilder('ip')
            .select('MAX(ip.rank)', 'max_rank')
            .where('ip.project_id = :project_id', { project_id: dto.project_id })
            .getRawOne();

          const maxRank = maxRankResult?.max_rank ?? 0;
          const maxRankBigInt = typeof maxRank === 'bigint' ? maxRank : BigInt(maxRank as any);

          rank = Number(maxRankBigInt + BigInt(1000000000));
        }
      } else if (dto.parent_id) {
        // Если есть parent_id, но не указан insert_before_id/insert_after_id
        // Вставляем сразу после родителя (или после последнего потомка родителя)

        // Находим родительскую задачу
        const parentIssueProject = await this.issueProjectRepository.findOne({
          where: {
            issue_id: dto.parent_id,
            project_id: dto.project_id,
          },
          relations: ['issue'],
        });

        if (parentIssueProject) {
          // Находим всех потомков родителя, чтобы вставить после последнего
          const allDescendants = await this.getAllDescendants(dto.parent_id);

          // Получаем все задачи проекта после родителя
          const issuesAfterParent = await this.issueProjectRepository
            .createQueryBuilder('ip')
            .leftJoinAndSelect('ip.issue', 'issue')
            .where('ip.project_id = :project_id', { project_id: dto.project_id })
            .andWhere('ip.rank > :parentRank', { parentRank: parentIssueProject.rank })
            .orderBy('ip.rank', 'ASC')
            .getMany();

          // Находим первую задачу, которая НЕ является потомком родителя
          let insertAfterRank = parentIssueProject.rank;
          let insertBeforeRank: number | null = null;

          for (const issueProject of issuesAfterParent) {
            if (!allDescendants.includes(issueProject.issue_id)) {
              // Это первая задача после всех потомков
              insertBeforeRank = issueProject.rank as number;
              break;
            }
            // Это потомок, обновляем insertAfterRank
            insertAfterRank = issueProject.rank as number;
          }

          // Вставляем между insertAfterRank и insertBeforeRank
          const afterRankBigInt = typeof insertAfterRank === 'bigint'
            ? insertAfterRank
            : BigInt(insertAfterRank as any);

          if (insertBeforeRank) {
            const beforeRankBigInt = typeof insertBeforeRank === 'bigint'
              ? insertBeforeRank
              : BigInt(insertBeforeRank as any);
            rank = Number((afterRankBigInt + beforeRankBigInt) / BigInt(2));
          } else {
            // Нет задач после потомков - добавляем в конец
            rank = Number(afterRankBigInt + BigInt(1000000000));
          }
        } else {
          // Родитель не найден в проекте - добавляем в конец
          const maxRankResult = await this.issueProjectRepository
            .createQueryBuilder('ip')
            .select('MAX(ip.rank)', 'max_rank')
            .where('ip.project_id = :project_id', { project_id: dto.project_id })
            .getRawOne();

          const maxRank = maxRankResult?.max_rank ?? 0;
          const maxRankBigInt = typeof maxRank === 'bigint' ? maxRank : BigInt(maxRank as any);

          rank = Number(maxRankBigInt + BigInt(1000000000));
        }
      } else {
        // Если ID не указан и нет parent_id, добавляем в конец
        const maxRankResult = await this.issueProjectRepository
          .createQueryBuilder('ip')
          .select('MAX(ip.rank)', 'max_rank')
          .where('ip.project_id = :project_id', { project_id: dto.project_id })
          .getRawOne();

        const maxRank = maxRankResult?.max_rank ?? 0;
        const maxRankBigInt = typeof maxRank === 'bigint' ? maxRank : BigInt(maxRank as any);

        rank = Number(maxRankBigInt + BigInt(1000000000));
      }

      const issueProject = this.issueProjectRepository.create({
        issue_id: savedIssue.id,
        project_id: dto.project_id,
        link_type: IssueLinkType.ORIGIN,
        rank: rank,
      });
      const savedIssueProject = await this.issueProjectRepository.save(issueProject);

      // Reload issueProject to get the number assigned by the trigger
      const reloadedIssueProject = await this.issueProjectRepository.findOne({
        where: { id: savedIssueProject.id },
      });

      // Set number from issue_projects to issue for response
      if (reloadedIssueProject?.number) {
        savedIssue.number = reloadedIssueProject.number;
      }
    }

    return new IssueResponseDTO(savedIssue);
  }

  /**
   * Получить все issues
   */
  async getAllIssues(): Promise<IssueResponseDTO[]> {
    const issues = await this.issueRepository.find();
    return issues.map((i) => new IssueResponseDTO(i));
  }

  /**
   * Получить issue по ID
   * @param issueId - ID задачи
   * @param projectId - ID проекта (опционально) для фильтрации projectLinks
   */
  async getIssueById(issueId: string, projectId?: string): Promise<IssueResponseDTO | null> {
    const issue = await this.issueRepository.findOne({
      where: { id: issueId },
      relations: ['updates', 'updates.author', 'updates.project', 'updates.responsibles', 'updates.responsibles.user'],
    });

    if (!issue) {
      return null;
    }

    // Загрузить все projectLinks для этой задачи с информацией о проектах
    const allProjectLinks = await this.issueProjectRepository
      .createQueryBuilder('ip')
      .leftJoinAndSelect('ip.project', 'project')
      .where('ip.issue_id = :issueId', { issueId })
      .select([
        'ip.id',
        'ip.issue_id',
        'ip.project_id',
        'ip.link_type',
        'ip.number',
        'project.code',
        'project.name',
      ])
      .getMany();

    // Фильтруем projectLinks в зависимости от того, из какого проекта запрос
    let filteredProjectLinks = allProjectLinks;

    if (projectId) {
      // Найти тип связи запрашиваемого проекта с этой задачей
      const currentProjectLink = allProjectLinks.find(link => link.project_id === projectId);

      if (currentProjectLink) {
        // Если запрос из ORIGIN проекта - показываем все связи
        if (currentProjectLink.link_type !== IssueLinkType.ORIGIN) {
          // Если запрос НЕ из ORIGIN проекта - показываем только:
          // 1. Связь с текущим проектом
          // 2. Связь с ORIGIN проектом
          filteredProjectLinks = allProjectLinks.filter(
            link => link.project_id === projectId || link.link_type === IssueLinkType.ORIGIN
          );
        }
      }
    }

    // Загрузить историю спринтов для этой задачи
    const { SprintIssue } = await import('../entities/SprintIssue');
    const sprintIssueRepo = AppDataSource.getRepository(SprintIssue);

    const sprintIssues = await sprintIssueRepo
      .createQueryBuilder('si')
      .leftJoinAndSelect('si.sprintRelease', 'sprint')
      .leftJoinAndSelect('sprint.project', 'project')
      .where('si.issue_id = :issueId', { issueId })
      .orderBy('sprint.release_date', 'DESC')
      .getMany();

    const sprintHistory = sprintIssues.map((si) => ({
      sprint_id: si.sprint_release_id,
      sprint_name: si.sprintRelease.name,
      sprint_release_date: si.sprintRelease.release_date,
      status_at_pack: si.status_at_pack,
      project_name: si.sprintRelease.project.name,
    }));

    const issueData = {
      ...issue,
      projectLinks: filteredProjectLinks.map((link) => ({
        id: link.id,
        project_id: link.project_id,
        link_type: link.link_type,
        number: link.number,
        project_code: link.project?.code || null,
        project_name: link.project?.name || null,
      })),
      sprintHistory,
    };

    return new IssueResponseDTO(issueData);
  }

  /**
   * Получить issues проекта
   */
  async getIssuesByProject(projectId: string): Promise<IssueResponseDTO[]> {
    const issueProjects = await this.issueProjectRepository.find({
      where: { project_id: projectId },
      relations: ['issue'],
    });

    return issueProjects.map((ip) => new IssueResponseDTO(ip.issue));
  }

  /**
   * Получить issues исполнителя
   */
  async getIssuesByAssignee(assigneeId: string): Promise<IssueResponseDTO[]> {
    const issues = await this.issueRepository.find({
      where: { assignee_id: assigneeId },
    });

    return issues.map((i) => new IssueResponseDTO(i));
  }

  /**
   * Обновить issue
   */
  async updateIssue(issueId: string, dto: UpdateIssueDTO): Promise<IssueResponseDTO | null> {
    const issue = await this.issueRepository.findOne({
      where: { id: issueId },
    });

    if (!issue) {
      return null;
    }

    const wasDueDateChanged = dto.due_date !== undefined && dto.due_date !== issue.due_date;

    if (dto.name) {
      issue.name = dto.name;
    }
    if (dto.due_date !== undefined) {
      issue.due_date = dto.due_date;
    }
    if (dto.assignee_id !== undefined) {
      issue.assignee_id = dto.assignee_id;
    }
    if (dto.parent_id !== undefined) {
      // Валидация parent_id: нельзя установить себя или своего потомка как родителя
      if (dto.parent_id) {
        // Проверяем, что не пытаемся установить себя как родителя
        if (dto.parent_id === issueId) {
          throw new Error('Issue cannot be its own parent');
        }

        // Проверяем, что не пытаемся установить своего потомка как родителя (создание циклической зависимости)
        const isDescendant = await this.isDescendantOf(dto.parent_id, issueId);
        if (isDescendant) {
          throw new Error('Cannot set a descendant as parent - would create a circular dependency');
        }
      }
      issue.parent_id = dto.parent_id || null;
    }

    if (dto.is_in_sprint !== undefined) {
      issue.is_in_sprint = dto.is_in_sprint;
    }

    const updatedIssue = await this.issueRepository.save(issue);

    // Если срок был изменен и указан author_id, создаем комментарий на сегодня
    if (wasDueDateChanged && dto.author_id && dto.create_status_update) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Проверяем, есть ли уже комментарий на сегодня
      const todayStatus = await this.issueUpdateRepository.findOne({
        where: { issue_id: issueId },
        order: { created_at: 'DESC' },
      });

      if (todayStatus) {
        const createdDate = new Date(todayStatus.created_at);
        createdDate.setHours(0, 0, 0, 0);

        // Если есть комментарий на сегодня, обновляем его due_date
        if (createdDate.getTime() === today.getTime()) {
          todayStatus.due_date = dto.due_date;
          await this.issueUpdateRepository.save(todayStatus);
        } else {
          // Создаем новый комментарий на сегодня с due_date
          const newStatus = this.issueUpdateRepository.create({
            issue_id: issueId,
            author_id: dto.author_id,
            comment: '',
            status_type: StatusType.BACKLOG,
            due_date: dto.due_date,
            created_at: today,
          });
          await this.issueUpdateRepository.save(newStatus);
        }
      } else {
        // Создаем новый комментарий на сегодня с due_date
        const newStatus = this.issueUpdateRepository.create({
          issue_id: issueId,
          author_id: dto.author_id,
          comment: '',
          status_type: StatusType.BACKLOG,
          due_date: dto.due_date,
          created_at: today,
        });
        await this.issueUpdateRepository.save(newStatus);
      }
    }

    return new IssueResponseDTO(updatedIssue);
  }

  /**
   * Удалить issue
   */
  async deleteIssue(issueId: string): Promise<boolean> {
    const result = await this.issueRepository.delete(issueId);
    return result.affected ? result.affected > 0 : false;
  }

  /**
   * Логическое удаление вопроса (soft delete)
   * Устанавливает deleted_at в текущее время
   */
  async softDeleteIssue(issueId: string): Promise<boolean> {
    const issue = await this.issueRepository.findOne({
      where: { id: issueId },
    });

    if (!issue) {
      throw new Error('Issue not found');
    }

    // Устанавливаем deleted_at в текущее время
    issue.deleted_at = new Date();
    await this.issueRepository.save(issue);

    return true;
  }

  /**
   * Получить вложенные задачи по ID родителя
   */
  async getChildrenIssues(parentId: string): Promise<IssueResponseDTO[]> {
    const issues = await this.issueRepository.find({
      where: { parent_id: parentId },
    });

    return issues.map((i) => new IssueResponseDTO(i));
  }

  /**
   * Получить задачу со всеми её потомками (рекурсивно)
   */
  async getIssueWithHierarchy(issueId: string): Promise<any | null> {
    const issue = await this.issueRepository.findOne({
      where: { id: issueId },
    });

    if (!issue) {
      return null;
    }

    const children = await this.issueRepository.find({
      where: { parent_id: issueId },
    });

    return {
      ...new IssueResponseDTO(issue),
      children: children.length > 0
        ? await Promise.all(children.map((child) => this.getIssueWithHierarchy(child.id)))
        : [],
    };
  }

  /**
   * Проверить, является ли childId потомком parentId
   */
  private async isDescendantOf(childId: string, parentId: string): Promise<boolean> {
    let currentIssue = await this.issueRepository.findOne({
      where: { id: childId },
    });

    while (currentIssue?.parent_id) {
      if (currentIssue.parent_id === parentId) {
        return true;
      }
      currentIssue = await this.issueRepository.findOne({
        where: { id: currentIssue.parent_id },
      });
    }

    return false;
  }

  /**
   * Получить всех потомков задачи (рекурсивно)
   */
  private async getAllDescendants(issueId: string): Promise<string[]> {
    const descendants: string[] = [];
    const children = await this.issueRepository.find({
      where: { parent_id: issueId },
    });

    for (const child of children) {
      descendants.push(child.id);
      const childDescendants = await this.getAllDescendants(child.id);
      descendants.push(...childDescendants);
    }

    return descendants;
  }

  /**
   * Получить только задачи верхнего уровня проекта (без родителей)
   */
  async getRootIssuesByProject(projectId: string): Promise<IssueResponseDTO[]> {
    const issueProjects = await this.issueProjectRepository.find({
      where: { project_id: projectId },
      relations: ['issue'],
    });

    const issues = issueProjects
      .map((ip) => ip.issue)
      .filter((issue) => issue.parent_id === null);

    return issues.map((i) => new IssueResponseDTO(i));
  }

  /**
   * Получить issues проекта с их дневными обновлениями
   */
  async getIssuesByProjectWithUpdates(
    projectId: string,
    filters?: { createdFrom?: string; createdTo?: string; dueFrom?: string; dueTo?: string }
  ): Promise<any[]> {
    const queryBuilder = this.issueProjectRepository
      .createQueryBuilder('ip')
      .leftJoinAndSelect('ip.issue', 'issue')
      .leftJoinAndSelect('issue.responsibles', 'issueResponsibles')
      .leftJoinAndSelect('issueResponsibles.user', 'issueResponsibleUser')
      .leftJoinAndSelect('issue.updates', 'updates')
      .leftJoinAndSelect('updates.responsibles', 'responsibles')
      .leftJoinAndSelect('responsibles.user', 'user')
      .where('ip.project_id = :project_id', { project_id: projectId })
      .andWhere('issue.deleted_at IS NULL') // Фильтруем удалённые вопросы
      .andWhere('issue.completed_in_sprint = false'); // Фильтруем завершённые в спринте

    // Apply date filters
    if (filters?.createdFrom) {
      queryBuilder.andWhere('issue.created_at >= :createdFrom', { createdFrom: filters.createdFrom });
    }
    if (filters?.createdTo) {
      queryBuilder.andWhere('issue.created_at <= :createdTo', { createdTo: `${filters.createdTo} 23:59:59` });
    }
    if (filters?.dueFrom) {
      queryBuilder.andWhere('issue.due_date >= :dueFrom', { dueFrom: filters.dueFrom });
    }
    if (filters?.dueTo) {
      queryBuilder.andWhere('issue.due_date <= :dueTo', { dueTo: filters.dueTo });
    }

    const issueProjects = await queryBuilder
      .orderBy('ip.rank', 'ASC')  // Используем rank вместо display_order
      .addOrderBy('updates.created_at', 'ASC')
      .getMany();

    // Создаем Map для быстрого доступа к номеру и типу связи по issue_id
    const issueNumberMap = new Map<string, number | null>();
    const issueLinkTypeMap = new Map<string, string>();
    issueProjects.forEach((ip) => {
      issueNumberMap.set(ip.issue_id, ip.number || null);
      issueLinkTypeMap.set(ip.issue_id, ip.link_type);
    });

    const issues = issueProjects.map((ip) => ip.issue);

    // Early return if no issues found (prevents empty IN clause error)
    if (issues.length === 0) {
      return [];
    }

    // Загрузить ВСЕ projectLinks для каждой задачи (для отображения эскалаций)
    const issueIds = issues.map((issue) => issue.id);
    const allProjectLinks = await this.issueProjectRepository
      .createQueryBuilder('ip')
      .leftJoinAndSelect('ip.project', 'project')
      .where('ip.issue_id IN (:...issueIds)', { issueIds })
      .select([
        'ip.id',
        'ip.issue_id',
        'ip.project_id',
        'ip.link_type',
        'ip.number',
        'project.code',
        'project.name',
      ])
      .getMany();

    // Группируем projectLinks по issue_id с фильтрацией
    const projectLinksByIssueId = new Map<string, any[]>();
    allProjectLinks.forEach((link) => {
      if (!projectLinksByIssueId.has(link.issue_id)) {
        projectLinksByIssueId.set(link.issue_id, []);
      }

      // Определяем тип связи запрашиваемого проекта с этой задачей
      const currentProjectLinkType = issueLinkTypeMap.get(link.issue_id);

      // Если запрос из ORIGIN проекта - показываем все связи
      if (currentProjectLinkType === IssueLinkType.ORIGIN) {
        projectLinksByIssueId.get(link.issue_id)!.push({
          id: link.id,
          project_id: link.project_id,
          link_type: link.link_type,
          number: link.number,
          project_code: link.project?.code || null,
          project_name: link.project?.name || null,
        });
      } else {
        // Если запрос НЕ из ORIGIN проекта - показываем только:
        // 1. Связь с текущим проектом
        // 2. Связь с ORIGIN проектом
        if (link.project_id === projectId || link.link_type === IssueLinkType.ORIGIN) {
          projectLinksByIssueId.get(link.issue_id)!.push({
            id: link.id,
            project_id: link.project_id,
            link_type: link.link_type,
            number: link.number,
            project_code: link.project?.code || null,
            project_name: link.project?.name || null,
          });
        }
      }
    });

    console.log(`[IssueService] Fetching issues for project ${projectId}, found ${issues.length} issues`);

    // Преобразуем данные в формат для фронтенда
    return issues.map((issue) => {
      console.log(`[IssueService] Processing issue ${issue.id} with ${issue.updates.length} updates`);

      // Сортируем по дате (новые в конце)
      const sortedUpdates = issue.updates.sort((a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );

      // Преобразуем responsibles из junction table
      let issueResponsibles: any[] = [];
      if (issue?.responsibles && Array.isArray(issue.responsibles)) {
        issueResponsibles = issue.responsibles.map((r: any) => ({
          id: r.user.id,
          name: r.user.name,
          account: r.user.account,
        }));
      }

      if (sortedUpdates.length === 0) {
        return {
          id: issue.id,
          number: issueNumberMap.get(issue.id) || null,
          question: issue.name,
          parent_id: issue.parent_id,
          due_date: issue.due_date,
          is_in_sprint: issue.is_in_sprint,
          issue_type: issue.issue_type,
          responsibles: issueResponsibles,
          projectLinks: projectLinksByIssueId.get(issue.id) || [],
          updates: [],
        };
      }

      // Получаем сегодняшнюю дату
      const today = new Date();
      const todayDateStr = `${String(today.getDate()).padStart(2, '0')}.${String(today.getMonth() + 1).padStart(2, '0')}.${today.getFullYear()}`;

      // Проверяем, был ли самый последний комментарий создан сегодня
      const lastUpdate = sortedUpdates[sortedUpdates.length - 1];
      const lastUpdateDate = new Date(lastUpdate.created_at);
      const lastUpdateDateStr = `${String(lastUpdateDate.getDate()).padStart(2, '0')}.${String(lastUpdateDate.getMonth() + 1).padStart(2, '0')}.${lastUpdateDate.getFullYear()}`;

      const isLastCommentToday = lastUpdateDateStr === todayDateStr;

      console.log(`[IssueService] Last update date: ${lastUpdateDateStr}, today: ${todayDateStr}, isToday: ${isLastCommentToday}`);

      // Возвращаем ВСЕ обновления (нужны для работы с предыдущими комментариями)
      const updatesForFrontend = sortedUpdates;

      // Преобразуем в формат фронтенда
      const updates = updatesForFrontend.map((update: any) => {
        const date = new Date(update.created_at);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        const dateStr = `${day}.${month}.${year} ${hours}:${minutes}`;

        // Извлекаем ответственных из junction таблицы
        let responsibles: any[] = [];
        if (update?.responsibles && Array.isArray(update.responsibles)) {
          responsibles = update.responsibles.map((r: any) => ({
            id: r.user.id,
            name: r.user.name,
            account: r.user.account,
          }));
        }

        return {
          id: update?.id,
          date: dateStr,
          comment: update?.comment || '',
          statusType: update?.status_type || 'BACKLOG',
          responsibles,
          due_date: update?.due_date || null,
        };
      });

      console.log(`[IssueService] Returning ${updates.length} updates for issue ${issue.id}`);

      return {
        id: issue.id,
        number: issueNumberMap.get(issue.id) || null,
        question: issue.name,
        parent_id: issue.parent_id,
        due_date: issue.due_date,
        is_in_sprint: issue.is_in_sprint,
        issue_type: issue.issue_type,
        responsibles: issueResponsibles,
        projectLinks: projectLinksByIssueId.get(issue.id) || [],
        updates,
      };
    });
  }

  /**
   * Обновить порядок отображения issues в проекте по insert_before_id
   */
  async updateIssueOrderByInsertBefore(projectId: string, issueId: string, insertBeforeId: string): Promise<void> {
    // Получаем информацию о перемещаемом вопросе
    const currentIssueProject = await this.issueProjectRepository.findOne({
      where: {
        issue_id: issueId,
        project_id: projectId,
      },
      relations: ['issue'],
    });

    if (!currentIssueProject) {
      throw new Error('Issue not found in this project');
    }

    // Получаем информацию о задаче перед которой нужно вставить
    const insertBeforeIssueProject = await this.issueProjectRepository.findOne({
      where: {
        issue_id: insertBeforeId,
        project_id: projectId,
      },
      relations: ['issue'],
    });

    if (!insertBeforeIssueProject) {
      throw new Error('Insert before issue not found in this project');
    }

    // Получаем все вопросы проекта, отсортированные по rank
    const allIssues = await this.issueProjectRepository.find({
      where: { project_id: projectId },
      order: { rank: 'ASC' },
      relations: ['issue'],
    });

    // Находим индекс задачи перед которой нужно вставить
    const insertBeforeIndex = allIssues.findIndex(ip => ip.id === insertBeforeIssueProject.id);

    if (insertBeforeIndex === -1) {
      throw new Error('Insert before issue not found in project');
    }

    // Получаем соседей для вставки (задача ДО insertBefore и сама insertBefore)
    const issueBefore = insertBeforeIndex > 0 ? allIssues[insertBeforeIndex - 1] : null;
    const issueAfter = allIssues[insertBeforeIndex]; // это и есть insertBeforeIssue

    // Валидация: проверяем, что не разрываем связь между родителем и ребёнком
    if (issueBefore && issueAfter) {
      const beforeIssue = issueBefore.issue;
      const afterIssue = issueAfter.issue;

      // Нельзя вставлять между родителем и его ребёнком
      if (afterIssue.parent_id === beforeIssue.id) {
        throw new Error('Cannot break parent-child relationship: cannot insert between a parent and its child');
      }
    }

    let newRank: number;

    if (issueBefore && issueAfter) {
      // Вставляем между issueBefore и insertBeforeIssue
      const rankBeforeBigInt = typeof issueBefore.rank === 'bigint'
        ? issueBefore.rank
        : BigInt(issueBefore.rank as any);
      const rankAfterBigInt = typeof issueAfter.rank === 'bigint'
        ? issueAfter.rank
        : BigInt(issueAfter.rank as any);

      newRank = Number((rankBeforeBigInt + rankAfterBigInt) / BigInt(2));
    } else {
      // Вставляем в начало (перед первой задачей)
      const rankAfterBigInt = typeof issueAfter.rank === 'bigint'
        ? issueAfter.rank
        : BigInt(issueAfter.rank as any);

      newRank = Number(rankAfterBigInt / BigInt(2));
    }

    // Обновляем ранг вопроса
    currentIssueProject.rank = newRank;
    await this.issueProjectRepository.save(currentIssueProject);
  }

  /**
   * Обновить порядок отображения issues в проекте (BIGINT rank-based)
   */
  async updateIssueOrder(projectId: string, issueId: string, newPosition: number): Promise<void> {
    // Получаем информацию о перемещаемом вопросе
    const currentIssueProject = await this.issueProjectRepository.findOne({
      where: {
        issue_id: issueId,
        project_id: projectId,
      },
      relations: ['issue'],
    });

    if (!currentIssueProject) {
      throw new Error('Issue not found in this project');
    }

    // Получаем все вопросы проекта, отсортированные по rank
    const allIssues = await this.issueProjectRepository.find({
      where: { project_id: projectId },
      order: { rank: 'ASC' },
      relations: ['issue'],
    });

    // Находим текущую позицию вопроса
    const currentPosition = allIssues.findIndex(ip => ip.id === currentIssueProject.id);

    // Если позиция не изменилась, выходим
    if (currentPosition === newPosition) {
      return;
    }

    // Валидация: проверяем, не разрывает ли перемещение связь родитель-ребёнок
    const movedIssue = currentIssueProject.issue;

    // Получаем соседей для новой позиции
    const issueBefore = newPosition > 0 ? allIssues[newPosition - 1] : null;
    const issueAfter = newPosition < allIssues.length - 1 ? allIssues[newPosition] : null;

    // Проверяем, что не разрываем связь между родителем и ребёнком
    if (issueBefore && issueAfter) {
      const beforeIssue = issueBefore.issue;
      const afterIssue = issueAfter.issue;

      // Нельзя вставлять между родителем и его ребёнком
      if (afterIssue.parent_id === beforeIssue.id) {
        throw new Error('Cannot break parent-child relationship: cannot insert between a parent and its child');
      }
    }

    let newRank: number;

    if (issueBefore && issueAfter) {
      // Есть соседи с обеих сторон - берём среднее
      const rankBeforeBigInt = typeof issueBefore.rank === 'bigint'
        ? issueBefore.rank
        : BigInt(issueBefore.rank as any);
      const rankAfterBigInt = typeof issueAfter.rank === 'bigint'
        ? issueAfter.rank
        : BigInt(issueAfter.rank as any);

      newRank = Number((rankBeforeBigInt + rankAfterBigInt) / BigInt(2));
    } else if (issueBefore) {
      // Есть только сосед до - добавляем после него
      const rankBeforeBigInt = typeof issueBefore.rank === 'bigint'
        ? issueBefore.rank
        : BigInt(issueBefore.rank as any);

      newRank = Number(rankBeforeBigInt + BigInt(1000000000));
    } else if (issueAfter) {
      // Есть только сосед после - добавляем перед ним
      const rankAfterBigInt = typeof issueAfter.rank === 'bigint'
        ? issueAfter.rank
        : BigInt(issueAfter.rank as any);

      newRank = Number(rankAfterBigInt / BigInt(2));
    } else {
      // Нет соседей (только один вопрос) - даём стандартный ранг
      newRank = 1000000000;
    }

    // Обновляем ранг родительского вопроса
    currentIssueProject.rank = newRank;
    await this.issueProjectRepository.save(currentIssueProject);

    // Если у перемещаемой задачи есть потомки, обновляем их rank
    // чтобы они шли сразу после родителя
    const descendants = await this.getAllDescendants(issueId);

    if (descendants.length > 0) {
      // Получаем все issue_projects для потомков
      const descendantProjects = await this.issueProjectRepository
        .createQueryBuilder('ip')
        .leftJoinAndSelect('ip.issue', 'issue')
        .where('ip.project_id = :projectId', { projectId })
        .andWhere('ip.issue_id IN (:...descendants)', { descendants })
        .getMany();

      // Сортируем потомков в иерархическом порядке (родители перед детьми)
      const sortedDescendants = this.sortByHierarchy(descendantProjects, issueId);

      // Обновляем rank для каждого потомка последовательно
      let currentRank = newRank;
      const rankIncrement = BigInt(100000); // Небольшой инкремент между потомками

      for (const descendantProject of sortedDescendants) {
        currentRank = Number(BigInt(currentRank) + rankIncrement);
        descendantProject.rank = currentRank;
        await this.issueProjectRepository.save(descendantProject);
      }
    }
  }

  /**
   * Сортирует задачи в иерархическом порядке (родители перед детьми)
   */
  private sortByHierarchy(issueProjects: any[], rootId: string): any[] {
    const result: any[] = [];
    const processedIds = new Set<string>();

    const addWithChildren = (parentId: string) => {
      const children = issueProjects.filter(
        ip => ip.issue?.parent_id === parentId && !processedIds.has(ip.issue_id)
      );

      for (const child of children) {
        result.push(child);
        processedIds.add(child.issue_id);
        addWithChildren(child.issue_id); // Рекурсивно добавляем потомков
      }
    };

    addWithChildren(rootId);
    return result;
  }

  /**
   * Escalate issue to parent project
   * Creates an ESCALATED link between issue and parent project
   * If parentProjectData provided, creates parent project first
   * @param userId - ID пользователя-создателя (используется как owner нового проекта)
   */
  async escalateIssue(issueId: string, parentProjectData?: any, userId?: string): Promise<IssueProject> {
    const Project = AppDataSource.getRepository(require('../entities/Project').Project);

    // Get issue with its origin project
    const issueProjects = await this.issueProjectRepository.find({
      where: { issue_id: issueId, link_type: IssueLinkType.ORIGIN },
      relations: ['project'],
    });

    if (issueProjects.length === 0) {
      throw new Error('Issue not found or has no origin project');
    }

    const originProject = issueProjects[0].project;
    let targetProject: any;

    // If parent project data provided, create new parent project
    if (parentProjectData) {
      // Generate unique code if not provided
      let projectCode = parentProjectData.code;

      if (!projectCode) {
        // Fetch all existing project codes in the same company
        const existingProjects = await Project.find({
          where: { company_id: originProject.company_id },
          select: ['code'],
        });
        const existingCodes = new Set(existingProjects.map((p: any) => p.code));

        // Generate unique code
        projectCode = await generateUniqueProjectCode(parentProjectData.name, existingCodes);
      }

      // Create new parent project
      const newParent = Project.create({
        name: parentProjectData.name,
        code: projectCode,
        description: parentProjectData.description || null,
        company_id: originProject.company_id, // Use origin project's company
        parent_id: null,
      });
      targetProject = await Project.save(newParent);

      // Set new project as parent of current project
      originProject.parent_id = targetProject.id;
      await Project.save(originProject);
    } else {
      // Use existing parent project
      if (!originProject.parent_id) {
        const error: any = new Error('NO_PARENT_PROJECT');
        error.currentProject = {
          id: originProject.id,
          name: originProject.name,
          company_id: originProject.company_id,
        };
        throw error;
      }

      targetProject = await Project.findOne({
        where: { id: originProject.parent_id },
      });

      if (!targetProject) {
        throw new Error('Parent project not found');
      }
    }

    // Check if already escalated to this project
    const existing = await this.issueProjectRepository.findOne({
      where: {
        issue_id: issueId,
        project_id: targetProject.id,
      },
    });

    if (existing) {
      // If already has ESCALATED link to this project
      if (existing.link_type === IssueLinkType.ESCALATED) {
        throw new Error('ALREADY_ESCALATED');
      }
      // If has other type of link (ORIGIN, etc.)
      throw new Error('Issue already linked to this project');
    }

    // Calculate rank for new position (add at the end of target project)
    const maxRankResult = await this.issueProjectRepository
      .createQueryBuilder('ip')
      .select('MAX(ip.rank)', 'max_rank')
      .where('ip.project_id = :project_id', { project_id: targetProject.id })
      .getRawOne();

    const maxRank = maxRankResult?.max_rank ?? 0;
    const maxRankBigInt = typeof maxRank === 'bigint' ? maxRank : BigInt(maxRank as any);
    const newRank = Number(maxRankBigInt + BigInt(1000000000));

    // Create ESCALATED link
    const issueProject = this.issueProjectRepository.create({
      issue_id: issueId,
      project_id: targetProject.id,
      link_type: IssueLinkType.ESCALATED,
      rank: newRank,
    });

    const saved = await this.issueProjectRepository.save(issueProject);

    // Reload to get the number assigned by trigger
    const reloaded = await this.issueProjectRepository.findOne({
      where: { id: saved.id },
      relations: ['project', 'issue'],
    });

    return reloaded!;
  }

  /**
   * Delegate issue to child project
   * Creates a DELEGATED link between issue and child project
   * If childProjectData provided, creates child project first
   * @param userId - ID пользователя-создателя (используется как owner нового проекта)
   */
  async delegateIssue(
    issueId: string,
    childProjectId?: string,
    childProjectData?: any,
    userId?: string
  ): Promise<IssueProject> {
    const Project = AppDataSource.getRepository(require('../entities/Project').Project);

    // Get issue with its origin project
    const issueProjects = await this.issueProjectRepository.find({
      where: { issue_id: issueId, link_type: IssueLinkType.ORIGIN },
      relations: ['project'],
    });

    if (issueProjects.length === 0) {
      throw new Error('Issue not found or has no origin project');
    }

    const originProject = issueProjects[0].project;
    let targetProject: any;

    // If child project data provided, create new child project
    if (childProjectData) {
      // Generate unique code if not provided
      let projectCode = childProjectData.code;

      if (!projectCode) {
        // Fetch all existing project codes in the same company
        const existingProjects = await Project.find({
          where: { company_id: originProject.company_id },
          select: ['code'],
        });
        const existingCodes = new Set(existingProjects.map((p: any) => p.code));

        // Generate unique code
        projectCode = await generateUniqueProjectCode(childProjectData.name, existingCodes);
      }

      // Create new child project
      const newChild = Project.create({
        name: childProjectData.name,
        code: projectCode,
        description: childProjectData.description || null,
        company_id: originProject.company_id, // Use origin project's company
        parent_id: originProject.id, // Set origin project as parent
      });
      targetProject = await Project.save(newChild);
    } else if (childProjectId) {
      // Use existing child project
      targetProject = await Project.findOne({
        where: { id: childProjectId },
      });

      if (!targetProject) {
        throw new Error('Child project not found');
      }

      // Verify that target is actually a child of origin project
      if (targetProject.parent_id !== originProject.id) {
        throw new Error('Target project is not a child of the origin project');
      }

      // Verify multi-tenancy (same company)
      if (targetProject.company_id !== originProject.company_id) {
        throw new Error('Cannot delegate to project in different company');
      }
    } else {
      // No child project ID or data provided - need to check if children exist
      const children = await Project.find({
        where: { parent_id: originProject.id },
      });

      const error: any = new Error('NO_CHILD_PROJECTS');
      error.currentProject = {
        id: originProject.id,
        name: originProject.name,
        company_id: originProject.company_id,
      };
      error.children = children;
      throw error;
    }

    // Check if already delegated to this project
    const existing = await this.issueProjectRepository.findOne({
      where: {
        issue_id: issueId,
        project_id: targetProject.id,
      },
    });

    if (existing) {
      // If already has DELEGATED link to this project
      if (existing.link_type === IssueLinkType.DELEGATED) {
        throw new Error('ALREADY_DELEGATED');
      }
      // If has other type of link (ORIGIN, etc.)
      throw new Error('Issue already linked to this project');
    }

    // Calculate rank for new position (add at the end of target project)
    const maxRankResult = await this.issueProjectRepository
      .createQueryBuilder('ip')
      .select('MAX(ip.rank)', 'max_rank')
      .where('ip.project_id = :project_id', { project_id: targetProject.id })
      .getRawOne();

    const maxRank = maxRankResult?.max_rank ?? 0;
    const maxRankBigInt = typeof maxRank === 'bigint' ? maxRank : BigInt(maxRank as any);
    const newRank = Number(maxRankBigInt + BigInt(1000000000));

    // Create DELEGATED link
    const issueProject = this.issueProjectRepository.create({
      issue_id: issueId,
      project_id: targetProject.id,
      link_type: IssueLinkType.DELEGATED,
      rank: newRank,
    });

    const saved = await this.issueProjectRepository.save(issueProject);

    // Reload to get the number assigned by trigger
    const reloaded = await this.issueProjectRepository.findOne({
      where: { id: saved.id },
      relations: ['project', 'issue'],
    });

    return reloaded!;
  }

  /**
   * Share issue with another project (creates SHARED link)
   * Target project can be any project in the same company
   * @param issueId - Issue ID to share
   * @param targetProjectId - Target project ID (optional if targetProjectCode provided)
   * @param targetProjectCode - Target project CODE (optional if targetProjectId provided)
   */
  async shareIssue(
    issueId: string,
    targetProjectId?: string,
    targetProjectCode?: string
  ): Promise<IssueProject> {
    const Project = AppDataSource.getRepository(require('../entities/Project').Project);

    // Get issue with its origin project
    const issueProjects = await this.issueProjectRepository.find({
      where: { issue_id: issueId, link_type: IssueLinkType.ORIGIN },
      relations: ['project'],
    });

    if (issueProjects.length === 0) {
      throw new Error('Issue not found or has no origin project');
    }

    const originProject = issueProjects[0].project;
    let targetProject: any;

    // Find target project by ID or CODE
    if (targetProjectId) {
      targetProject = await Project.findOne({
        where: { id: targetProjectId },
      });
    } else if (targetProjectCode) {
      targetProject = await Project.findOne({
        where: { code: targetProjectCode },
      });
    } else {
      throw new Error('Either target_project_id or target_project_code must be provided');
    }

    if (!targetProject) {
      throw new Error('Target project not found');
    }

    // Validation: cannot share to the same project (ORIGIN)
    if (targetProject.id === originProject.id) {
      throw new Error('Cannot share issue to its origin project');
    }

    // Validation: multi-tenancy check (same company)
    if (targetProject.company_id !== originProject.company_id) {
      throw new Error('Cannot share to project in different company');
    }

    // Check if already linked to this project
    const existing = await this.issueProjectRepository.findOne({
      where: {
        issue_id: issueId,
        project_id: targetProject.id,
      },
    });

    if (existing) {
      // If already has SHARED link to this project
      if (existing.link_type === IssueLinkType.SHARED) {
        throw new Error('ALREADY_SHARED');
      }
      // If has other type of link (ORIGIN, ESCALATED, DELEGATED)
      throw new Error('Issue already linked to this project');
    }

    // Calculate rank for new position (add at the end of target project)
    const maxRankResult = await this.issueProjectRepository
      .createQueryBuilder('ip')
      .select('MAX(ip.rank)', 'max_rank')
      .where('ip.project_id = :project_id', { project_id: targetProject.id })
      .getRawOne();

    const maxRank = maxRankResult?.max_rank ?? 0;
    const maxRankBigInt = typeof maxRank === 'bigint' ? maxRank : BigInt(maxRank as any);
    const newRank = Number(maxRankBigInt + BigInt(1000000000));

    // Create SHARED link
    const issueProject = this.issueProjectRepository.create({
      issue_id: issueId,
      project_id: targetProject.id,
      link_type: IssueLinkType.SHARED,
      rank: newRank,
    });

    const saved = await this.issueProjectRepository.save(issueProject);

    // Reload to get the number assigned by trigger
    const reloaded = await this.issueProjectRepository.findOne({
      where: { id: saved.id },
      relations: ['project', 'issue'],
    });

    return reloaded!;
  }

  /**
   * Удалить связь вопроса с проектом
   * Нельзя удалить:
   * - Последнюю ORIGIN связь
   * - Последнюю связь вообще (задача должна быть хотя бы в одном проекте)
   */
  async removeProjectLink(issueId: string, projectId: string): Promise<void> {
    const Project = AppDataSource.getRepository(require('../entities/Project').Project);

    // 1. Найти связь
    const link = await this.issueProjectRepository.findOne({
      where: { issue_id: issueId, project_id: projectId },
    });

    if (!link) {
      throw new Error('LINK_NOT_FOUND');
    }

    // 2. Получить issue и project для проверки multi-tenancy
    const issue = await this.issueRepository.findOne({
      where: { id: issueId },
      relations: ['projectLinks', 'projectLinks.project'],
    });

    const project = await Project.findOne({
      where: { id: projectId },
    });

    if (!issue || !project) {
      throw new Error('LINK_NOT_FOUND');
    }

    // 3. Multi-tenancy проверка
    const originLink = issue.projectLinks.find((pl: any) => pl.link_type === IssueLinkType.ORIGIN);
    if (!originLink || !originLink.project) {
      throw new Error('ISSUE_HAS_NO_ORIGIN');
    }

    if (originLink.project.company_id !== project.company_id) {
      throw new Error('MULTI_TENANCY_VIOLATION');
    }

    // 4. Проверить что это не последняя связь
    const totalLinks = issue.projectLinks.length;
    if (totalLinks <= 1) {
      throw new Error('CANNOT_REMOVE_LAST_LINK');
    }

    // 5. Если удаляем ORIGIN связь, проверить что есть другие ORIGIN
    if (link.link_type === IssueLinkType.ORIGIN) {
      const originCount = issue.projectLinks.filter(
        (pl: any) => pl.link_type === IssueLinkType.ORIGIN
      ).length;

      if (originCount <= 1) {
        throw new Error('CANNOT_REMOVE_LAST_ORIGIN');
      }
    }

    // 6. Удалить связь
    await this.issueProjectRepository.remove(link);
  }

  /**
   * Set issue type (REGULAR, BUG, ROUTINE)
   */
  async setIssueType(issueId: string, issueType: 'REGULAR' | 'BUG' | 'ROUTINE'): Promise<IssueResponseDTO> {
    const issue = await this.issueRepository.findOne({
      where: { id: issueId },
      relations: ['responsibles', 'responsibles.user', 'projectLinks', 'projectLinks.project'],
    });

    if (!issue) {
      throw new Error('Issue not found');
    }

    // Toggle logic: if already same type, set to REGULAR
    if (issue.issue_type === issueType && issueType !== 'REGULAR') {
      issue.issue_type = 'REGULAR';
    } else {
      issue.issue_type = issueType;
    }

    await this.issueRepository.save(issue);

    return new IssueResponseDTO(issue);
  }
}
