import { AppDataSource } from '../config/database';
import { Issue } from '../entities/Issue';
import { IssueProject, IssueLinkType } from '../entities/IssueProject';
import { IssueUpdate, StatusType } from '../entities/IssueUpdate';
import { CreateIssueDTO, UpdateIssueDTO, IssueResponseDTO } from '../dtos/IssueDTO';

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
   */
  async getIssueById(issueId: string): Promise<IssueResponseDTO | null> {
    const issue = await this.issueRepository.findOne({
      where: { id: issueId },
      relations: ['updates', 'updates.author', 'updates.responsibles', 'updates.responsibles.user'],
    });

    if (!issue) {
      return null;
    }

    return new IssueResponseDTO(issue);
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
  async getIssuesByProjectWithUpdates(projectId: string): Promise<any[]> {
    const issueProjects = await this.issueProjectRepository
      .createQueryBuilder('ip')
      .leftJoinAndSelect('ip.issue', 'issue')
      .leftJoinAndSelect('issue.responsibles', 'issueResponsibles')
      .leftJoinAndSelect('issueResponsibles.user', 'issueResponsibleUser')
      .leftJoinAndSelect('issue.updates', 'updates')
      .leftJoinAndSelect('updates.responsibles', 'responsibles')
      .leftJoinAndSelect('responsibles.user', 'user')
      .where('ip.project_id = :project_id', { project_id: projectId })
      .orderBy('ip.rank', 'ASC')  // Используем rank вместо display_order
      .addOrderBy('updates.created_at', 'ASC')
      .getMany();

    // Создаем Map для быстрого доступа к номеру по issue_id
    const issueNumberMap = new Map<string, number | null>();
    issueProjects.forEach((ip) => {
      issueNumberMap.set(ip.issue_id, ip.number || null);
    });

    const issues = issueProjects.map((ip) => ip.issue);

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
          responsibles: issueResponsibles,
          projectLinks: [{ project_id: projectId, number: issueNumberMap.get(issue.id) || null }],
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
        responsibles: issueResponsibles,
        projectLinks: [{ project_id: projectId, number: issueNumberMap.get(issue.id) || null }],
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
}
