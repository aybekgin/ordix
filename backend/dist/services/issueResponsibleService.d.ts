import { IssueResponsible } from '../entities/IssueResponsible';
import { User } from '../entities/User';
export declare class IssueResponsibleService {
    private responsibleRepository;
    private userRepository;
    /**
     * Добавить пользователя в ответственные за issue
     */
    addResponsible(issueId: string, userId: string): Promise<IssueResponsible>;
    /**
     * Получить список ответственных за issue
     */
    getResponsibles(issueId: string): Promise<User[]>;
    /**
     * Удалить пользователя из ответственных
     */
    removeResponsible(issueId: string, userId: string): Promise<boolean>;
}
//# sourceMappingURL=issueResponsibleService.d.ts.map