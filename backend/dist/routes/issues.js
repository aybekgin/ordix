"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const issueService_1 = require("../services/issueService");
const router = (0, express_1.Router)();
const issueService = new issueService_1.IssueService();
/**
 * POST /api/issues
 * Создать новый issue
 */
router.post('/', async (req, res) => {
    try {
        const { project_id, name, due_date, assignee_id, parent_id, insert_after_id } = req.body;
        if (!project_id || !name || !due_date) {
            res.status(400).json({
                error: 'project_id, name, and due_date are required',
            });
            return;
        }
        const dto = {
            project_id,
            name,
            due_date,
            assignee_id,
            parent_id,
            insert_after_id,
        };
        const issue = await issueService.createIssue(dto);
        res.status(201).json({
            message: 'Issue created successfully',
            issue,
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to create issue' });
    }
});
/**
 * GET /api/issues
 * Получить все issues
 */
router.get('/', async (req, res) => {
    try {
        const issues = await issueService.getAllIssues();
        res.json(issues);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch issues' });
    }
});
/**
 * GET /api/issues/:id
 * Получить issue по ID
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const issue = await issueService.getIssueById(id);
        if (!issue) {
            res.status(404).json({ error: 'Issue not found' });
            return;
        }
        res.json(issue);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch issue' });
    }
});
/**
 * GET /api/issues/:id/hierarchy
 * Получить задачу со всей её иерархией (рекурсивно)
 */
router.get('/:id/hierarchy', async (req, res) => {
    try {
        const { id } = req.params;
        const issue = await issueService.getIssueWithHierarchy(id);
        if (!issue) {
            res.status(404).json({ error: 'Issue not found' });
            return;
        }
        res.json(issue);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch issue hierarchy' });
    }
});
/**
 * GET /api/issues/:parentId/children
 * Получить все вложенные задачи по ID родителя
 */
router.get('/:parentId/children', async (req, res) => {
    try {
        const { parentId } = req.params;
        const issues = await issueService.getChildrenIssues(parentId);
        res.json(issues);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch child issues' });
    }
});
/**
 * GET /api/issues/project/:projectId/with-updates
 * Получить issues проекта с их дневными обновлениями
 */
router.get('/project/:projectId/with-updates', async (req, res) => {
    try {
        const { projectId } = req.params;
        const issues = await issueService.getIssuesByProjectWithUpdates(projectId);
        res.json(issues);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch issues' });
    }
});
/**
 * GET /api/issues/project/:projectId
 * Получить issues проекта
 */
router.get('/project/:projectId', async (req, res) => {
    try {
        const { projectId } = req.params;
        const issues = await issueService.getIssuesByProject(projectId);
        res.json(issues);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch issues' });
    }
});
/**
 * GET /api/issues/assignee/:assigneeId
 * Получить issues исполнителя
 */
router.get('/assignee/:assigneeId', async (req, res) => {
    try {
        const { assigneeId } = req.params;
        const issues = await issueService.getIssuesByAssignee(assigneeId);
        res.json(issues);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch issues' });
    }
});
/**
 * PUT /api/issues/:id
 * Обновить issue
 */
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const dto = req.body;
        const issue = await issueService.updateIssue(id, dto);
        if (!issue) {
            res.status(404).json({ error: 'Issue not found' });
            return;
        }
        res.json({
            message: 'Issue updated successfully',
            issue,
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to update issue' });
    }
});
/**
 * GET /api/issues/project/:projectId/root
 * Получить только задачи верхнего уровня проекта (без родителей)
 */
router.get('/project/:projectId/root', async (req, res) => {
    try {
        const { projectId } = req.params;
        const issues = await issueService.getRootIssuesByProject(projectId);
        res.json(issues);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch root issues' });
    }
});
/**
 * PATCH /api/issues/:projectId/:issueId/order
 * Обновить порядок отображения issue в проекте
 */
router.patch('/:projectId/:issueId/order', async (req, res) => {
    try {
        const { projectId, issueId } = req.params;
        const { new_position } = req.body;
        if (new_position === undefined || new_position < 0) {
            res.status(400).json({
                error: 'new_position is required and must be >= 0',
            });
            return;
        }
        await issueService.updateIssueOrder(projectId, issueId, new_position);
        res.json({ message: 'Issue order updated successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to update issue order' });
    }
});
/**
 * DELETE /api/issues/:id
 * Удалить issue
 */
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const success = await issueService.deleteIssue(id);
        if (!success) {
            res.status(404).json({ error: 'Issue not found' });
            return;
        }
        res.json({ message: 'Issue deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to delete issue' });
    }
});
exports.default = router;
//# sourceMappingURL=issues.js.map