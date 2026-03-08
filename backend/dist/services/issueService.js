"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IssueService = void 0;
const database_1 = require("../config/database");
const Issue_1 = require("../entities/Issue");
const IssueProject_1 = require("../entities/IssueProject");
const TaskStatusUpdate_1 = require("../entities/TaskStatusUpdate");
const IssueDTO_1 = require("../dtos/IssueDTO");
class IssueService {
    constructor() {
        this.issueRepository = database_1.AppDataSource.getRepository(Issue_1.Issue);
        this.issueProjectRepository = database_1.AppDataSource.getRepository(IssueProject_1.IssueProject);
        this.taskStatusRepository = database_1.AppDataSource.getRepository(TaskStatusUpdate_1.TaskStatusUpdate);
    }
    /**
     * Создать новый issue
     * Номер автоматически генерируется триггером БД при INSERT
     */
    async createIssue(dto) {
        const issue = this.issueRepository.create({
            name: dto.name,
            due_date: dto.due_date,
            assignee_id: dto.assignee_id || null,
            parent_id: dto.parent_id || null,
            // number будет установлен триггером БД, не передаём его
        });
        const savedIssue = await this.issueRepository.save(issue);
        // Создаем связь issue-project с типом ORIGIN
        if (dto.project_id) {
            const issueProject = this.issueProjectRepository.create({
                issue_id: savedIssue.id,
                project_id: dto.project_id,
                link_type: IssueProject_1.IssueLinkType.ORIGIN,
            });
            await this.issueProjectRepository.save(issueProject);
        }
        // Reload the issue to get the number assigned by the trigger
        const reloadedIssue = await this.issueRepository.findOne({
            where: { id: savedIssue.id },
        });
        return new IssueDTO_1.IssueResponseDTO(reloadedIssue || savedIssue);
    }
    /**
     * Получить все issues
     */
    async getAllIssues() {
        const issues = await this.issueRepository.find();
        return issues.map((i) => new IssueDTO_1.IssueResponseDTO(i));
    }
    /**
     * Получить issue по ID
     */
    async getIssueById(issueId) {
        const issue = await this.issueRepository.findOne({
            where: { id: issueId },
        });
        if (!issue) {
            return null;
        }
        return new IssueDTO_1.IssueResponseDTO(issue);
    }
    /**
     * Получить issues проекта
     */
    async getIssuesByProject(projectId) {
        const issueProjects = await this.issueProjectRepository.find({
            where: { project_id: projectId },
            relations: ['issue'],
        });
        return issueProjects.map((ip) => new IssueDTO_1.IssueResponseDTO(ip.issue));
    }
    /**
     * Получить issues исполнителя
     */
    async getIssuesByAssignee(assigneeId) {
        const issues = await this.issueRepository.find({
            where: { assignee_id: assigneeId },
        });
        return issues.map((i) => new IssueDTO_1.IssueResponseDTO(i));
    }
    /**
     * Обновить issue
     */
    async updateIssue(issueId, dto) {
        const issue = await this.issueRepository.findOne({
            where: { id: issueId },
        });
        if (!issue) {
            return null;
        }
        const wasDueDateChanged = dto.due_date && dto.due_date !== issue.due_date;
        if (dto.name) {
            issue.name = dto.name;
        }
        if (dto.due_date) {
            issue.due_date = dto.due_date;
        }
        if (dto.assignee_id !== undefined) {
            issue.assignee_id = dto.assignee_id;
        }
        if (dto.parent_id !== undefined) {
            issue.parent_id = dto.parent_id || null;
        }
        const updatedIssue = await this.issueRepository.save(issue);
        // Если срок был изменен и указан author_id, создаем комментарий на сегодня
        if (wasDueDateChanged && dto.author_id && dto.create_status_update) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            // Проверяем, есть ли уже комментарий на сегодня
            const todayStatus = await this.taskStatusRepository.findOne({
                where: { issue_id: issueId },
                order: { created_at: 'DESC' },
            });
            if (todayStatus) {
                const createdDate = new Date(todayStatus.created_at);
                createdDate.setHours(0, 0, 0, 0);
                // Если есть комментарий на сегодня, обновляем его due_date
                if (createdDate.getTime() === today.getTime()) {
                    todayStatus.due_date = dto.due_date;
                    await this.taskStatusRepository.save(todayStatus);
                }
                else {
                    // Создаем новый комментарий на сегодня с due_date
                    const newStatus = this.taskStatusRepository.create({
                        issue_id: issueId,
                        author_id: dto.author_id,
                        comment: '',
                        status_type: TaskStatusUpdate_1.StatusType.NORMAL,
                        due_date: dto.due_date,
                        created_at: today,
                    });
                    await this.taskStatusRepository.save(newStatus);
                }
            }
            else {
                // Создаем новый комментарий на сегодня с due_date
                const newStatus = this.taskStatusRepository.create({
                    issue_id: issueId,
                    author_id: dto.author_id,
                    comment: '',
                    status_type: TaskStatusUpdate_1.StatusType.NORMAL,
                    due_date: dto.due_date,
                    created_at: today,
                });
                await this.taskStatusRepository.save(newStatus);
            }
        }
        return new IssueDTO_1.IssueResponseDTO(updatedIssue);
    }
    /**
     * Удалить issue
     */
    async deleteIssue(issueId) {
        const result = await this.issueRepository.delete(issueId);
        return result.affected ? result.affected > 0 : false;
    }
    /**
     * Получить вложенные задачи по ID родителя
     */
    async getChildrenIssues(parentId) {
        const issues = await this.issueRepository.find({
            where: { parent_id: parentId },
        });
        return issues.map((i) => new IssueDTO_1.IssueResponseDTO(i));
    }
    /**
     * Получить задачу со всеми её потомками (рекурсивно)
     */
    async getIssueWithHierarchy(issueId) {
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
            ...new IssueDTO_1.IssueResponseDTO(issue),
            children: children.length > 0
                ? await Promise.all(children.map((child) => this.getIssueWithHierarchy(child.id)))
                : [],
        };
    }
    /**
     * Получить только задачи верхнего уровня проекта (без родителей)
     */
    async getRootIssuesByProject(projectId) {
        const issueProjects = await this.issueProjectRepository.find({
            where: { project_id: projectId },
            relations: ['issue'],
        });
        const issues = issueProjects
            .map((ip) => ip.issue)
            .filter((issue) => issue.parent_id === null);
        return issues.map((i) => new IssueDTO_1.IssueResponseDTO(i));
    }
    /**
     * Получить issues проекта с их дневными обновлениями
     */
    async getIssuesByProjectWithUpdates(projectId) {
        const issueProjects = await this.issueProjectRepository.find({
            where: { project_id: projectId },
            relations: ['issue', 'issue.statusUpdates', 'issue.statusUpdates.responsibles', 'issue.statusUpdates.responsibles.user'],
        });
        const issues = issueProjects.map((ip) => ip.issue);
        console.log(`[IssueService] Fetching issues for project ${projectId}, found ${issues.length} issues`);
        // Преобразуем данные в формат для фронтенда
        return issues.map((issue) => {
            console.log(`[IssueService] Processing issue ${issue.id} with ${issue.statusUpdates.length} updates`);
            // Группируем обновления по датам
            const updatesByDate = new Map();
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
                updatesByDate.get(dateStr).push(update);
            });
            // Преобразуем в формат фронтенда
            const updates = Array.from(updatesByDate.entries()).map(([date, statusUpdates]) => {
                const latestUpdate = statusUpdates[statusUpdates.length - 1];
                // Извлекаем ответственных из junction таблицы
                let responsibles = [];
                if (latestUpdate?.responsibles && Array.isArray(latestUpdate.responsibles)) {
                    responsibles = latestUpdate.responsibles.map((r) => ({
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
                number: issue.number,
                question: issue.name,
                parent_id: issue.parent_id,
                updates,
            };
        });
    }
}
exports.IssueService = IssueService;
//# sourceMappingURL=issueService.js.map