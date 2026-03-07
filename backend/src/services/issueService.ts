import { AppDataSource } from '../config/database';
import { Issue } from '../entities/Issue';
import { TaskStatusUpdate } from '../entities/TaskStatusUpdate';
import { CreateIssueDTO, UpdateIssueDTO, IssueResponseDTO } from '../dtos/IssueDTO';

export class IssueService {
  private issueRepository = AppDataSource.getRepository(Issue);

  /**
   * Создать новый issue
   */
  async createIssue(dto: CreateIssueDTO): Promise<IssueResponseDTO> {
    const issue = this.issueRepository.create({
      project_id: dto.project_id,
      name: dto.name,
      due_date: dto.due_date,
      assignee_id: dto.assignee_id || null,
    });

    const savedIssue = await this.issueRepository.save(issue);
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
    const issues = await this.issueRepository.find({
      where: { project_id: projectId },
    });

    return issues.map((i) => new IssueResponseDTO(i));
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

    if (dto.name) {
      issue.name = dto.name;
    }
    if (dto.due_date) {
      issue.due_date = dto.due_date;
    }
    if (dto.assignee_id !== undefined) {
      issue.assignee_id = dto.assignee_id;
    }

    const updatedIssue = await this.issueRepository.save(issue);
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
   * Получить issues проекта с их дневными обновлениями
   */
  async getIssuesByProjectWithUpdates(projectId: string): Promise<any[]> {
    const issues = await this.issueRepository.find({
      where: { project_id: projectId },
      relations: ['statusUpdates', 'statusUpdates.responsibles', 'statusUpdates.responsibles.user'],
    });

    console.log(`[IssueService] Fetching issues for project ${projectId}, found ${issues.length} issues`);

    // Преобразуем данные в формат для фронтенда
    return issues.map((issue) => {
      console.log(`[IssueService] Processing issue ${issue.id} with ${issue.statusUpdates.length} updates`);

      // Группируем обновления по датам
      const updatesByDate = new Map<string, any>();

      issue.statusUpdates.forEach((update) => {
        const date = new Date(update.created_at);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const dateStr = `${day}.${month}.${year}`;

        console.log(`[IssueService] Update from ${update.created_at} -> dateStr: ${dateStr}, comment: "${update.comment}"`);

        if (!updatesByDate.has(dateStr)) {
          updatesByDate.set(dateStr, []);
        }
        updatesByDate.get(dateStr)!.push(update);
      });

      // Преобразуем в формат фронтенда
      const updates = Array.from(updatesByDate.entries()).map(([date, statusUpdates]) => {
        const latestUpdate = statusUpdates[statusUpdates.length - 1];

        // Извлекаем ответственных из junction таблицы
        let responsibles: any[] = [];
        if (latestUpdate?.responsibles && Array.isArray(latestUpdate.responsibles)) {
          responsibles = latestUpdate.responsibles.map((r: any) => ({
            id: r.user.id,
            name: r.user.name,
            account: r.user.account,
          }));
        }

        return {
          id: latestUpdate?.id,
          date,
          comment: latestUpdate?.comment || '',
          statusType: latestUpdate?.status_type || 'NORMAL',
          responsibles,
        };
      });

      console.log(`[IssueService] Grouped into ${updates.length} date buckets`);

      return {
        id: issue.id,
        question: issue.name,
        updates,
      };
    });
  }
}
