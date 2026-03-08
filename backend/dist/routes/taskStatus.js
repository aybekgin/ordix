"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const taskStatusService_1 = require("../services/taskStatusService");
const TaskStatusUpdateDTO_1 = require("../dtos/TaskStatusUpdateDTO");
const router = (0, express_1.Router)();
const statusService = new taskStatusService_1.TaskStatusService();
/**
 * POST /api/task-status
 * Добавить новый статус update для issue на конкретную дату
 */
router.post('/', async (req, res) => {
    try {
        const { issue_id, author_id, comment, status_type, date, responsible_id } = req.body;
        console.log('[TaskStatus POST] Received payload:', {
            issue_id,
            author_id,
            comment,
            status_type,
            date,
            responsible_id,
            receivedAt: new Date().toISOString(),
        });
        if (!issue_id || !author_id || !comment) {
            res.status(400).json({
                error: 'issue_id, author_id, and comment are required',
            });
            return;
        }
        // Валидация status_type только если он предоставлен
        if (status_type && !Object.values(TaskStatusUpdateDTO_1.StatusTypeDTO).includes(status_type)) {
            res.status(400).json({
                error: `status_type must be one of: ${Object.values(TaskStatusUpdateDTO_1.StatusTypeDTO).join(', ')}`,
            });
            return;
        }
        const dto = {
            issue_id,
            author_id,
            comment,
            status_type,
            date, // опциональная дата (ДД.ММ.ГГГГ формат)
            responsible_id, // опциональный ID ответственного
        };
        const status = await statusService.createOrUpdateTaskStatus(dto);
        console.log('[TaskStatus POST] Response:', status);
        res.status(201).json({
            message: 'Issue status updated successfully',
            status,
        });
    }
    catch (error) {
        console.error('[TaskStatus POST] Error:', error);
        res.status(500).json({ error: error.message || 'Failed to update issue status' });
    }
});
/**
 * GET /api/task-status/:issueId
 * Получить всю историю статусов issue
 */
router.get('/:issueId', async (req, res) => {
    try {
        const { issueId } = req.params;
        const statuses = await statusService.getIssueStatusHistory(issueId);
        res.json(statuses);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch status history' });
    }
});
/**
 * GET /api/task-status/:issueId/today
 * Получить статус issue за сегодня
 */
router.get('/:issueId/today', async (req, res) => {
    try {
        const { issueId } = req.params;
        const status = await statusService.getTodayIssueStatus(issueId);
        if (!status) {
            res.status(404).json({ error: 'No status update for today' });
            return;
        }
        res.json(status);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch today status' });
    }
});
/**
 * PUT /api/task-status/:id
 * Обновить статус
 */
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const dto = req.body;
        console.log('[TaskStatus PUT] Received update:', { id, dto });
        const status = await statusService.updateTaskStatus(id, dto);
        console.log('[TaskStatus PUT] Updated status:', status);
        if (!status) {
            res.status(404).json({ error: 'Status not found' });
            return;
        }
        res.json({
            message: 'Status updated successfully',
            status,
        });
    }
    catch (error) {
        console.error('[TaskStatus PUT] Error:', error);
        res.status(500).json({ error: error.message || 'Failed to update status' });
    }
});
/**
 * DELETE /api/task-status/:id
 * Удалить статус
 */
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const success = await statusService.deleteTaskStatus(id);
        if (!success) {
            res.status(404).json({ error: 'Status not found' });
            return;
        }
        res.json({ message: 'Status deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to delete status' });
    }
});
exports.default = router;
//# sourceMappingURL=taskStatus.js.map