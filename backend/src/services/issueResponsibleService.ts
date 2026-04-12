import { AppDataSource } from '../config/database';
import { IssueResponsible } from '../entities/IssueResponsible';
import { User } from '../entities/User';

export class IssueResponsibleService {
  private responsibleRepository = AppDataSource.getRepository(IssueResponsible);
  private userRepository = AppDataSource.getRepository(User);

  /**
   * Добавить пользователя в ответственные за issue
   */
  async addResponsible(issueId: string, userId: string): Promise<IssueResponsible> {
    // Проверяем, что пользователь существует
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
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
