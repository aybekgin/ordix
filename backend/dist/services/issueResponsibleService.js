"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IssueResponsibleService = void 0;
const database_1 = require("../config/database");
const IssueResponsible_1 = require("../entities/IssueResponsible");
const User_1 = require("../entities/User");
class IssueResponsibleService {
    constructor() {
        this.responsibleRepository = database_1.AppDataSource.getRepository(IssueResponsible_1.IssueResponsible);
        this.userRepository = database_1.AppDataSource.getRepository(User_1.User);
    }
    /**
     * Добавить пользователя в ответственные за issue
     */
    async addResponsible(issueId, userId) {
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
            throw new Error('User is already responsible for this issue');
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
    async getResponsibles(issueId) {
        const responsibles = await this.responsibleRepository.find({
            where: { issue_id: issueId },
            relations: ['user'],
        });
        return responsibles.map((r) => r.user);
    }
    /**
     * Удалить пользователя из ответственных
     */
    async removeResponsible(issueId, userId) {
        const result = await this.responsibleRepository.delete({
            issue_id: issueId,
            user_id: userId,
        });
        return result.affected > 0;
    }
}
exports.IssueResponsibleService = IssueResponsibleService;
//# sourceMappingURL=issueResponsibleService.js.map