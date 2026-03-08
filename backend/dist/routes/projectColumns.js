"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const projectColumnService_1 = require("../services/projectColumnService");
const router = (0, express_1.Router)();
const projectColumnService = new projectColumnService_1.ProjectColumnService();
/**
 * GET /api/projects/:projectId/columns
 * Получить все столбцы проекта
 */
router.get('/:projectId/columns', async (req, res) => {
    try {
        const { projectId } = req.params;
        const columns = await projectColumnService.getColumnsByProject(projectId);
        res.json(columns);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch columns' });
    }
});
/**
 * POST /api/projects/:projectId/columns
 * Создать новый столбец
 */
router.post('/:projectId/columns', async (req, res) => {
    try {
        const { projectId } = req.params;
        const { date } = req.body;
        if (!date) {
            res.status(400).json({ error: 'date is required' });
            return;
        }
        const dto = {
            project_id: projectId,
            column_date: date,
        };
        const column = await projectColumnService.createColumn(dto);
        res.status(201).json({
            message: 'Column created successfully',
            column,
        });
    }
    catch (error) {
        res.status(400).json({ error: error.message || 'Failed to create column' });
    }
});
/**
 * PATCH /api/projects/:projectId/columns/:columnId
 * Обновить столбец
 */
router.patch('/:projectId/columns/:columnId', async (req, res) => {
    try {
        const { columnId } = req.params;
        const dto = req.body;
        const column = await projectColumnService.updateColumn(columnId, dto);
        if (!column) {
            res.status(404).json({ error: 'Column not found' });
            return;
        }
        res.json({
            message: 'Column updated successfully',
            column,
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to update column' });
    }
});
/**
 * DELETE /api/projects/:projectId/columns/:columnId
 * Удалить столбец (мягкое удаление)
 */
router.delete('/:projectId/columns/:columnId', async (req, res) => {
    try {
        const { columnId } = req.params;
        const success = await projectColumnService.deleteColumn(columnId);
        if (!success) {
            res.status(404).json({ error: 'Column not found' });
            return;
        }
        res.json({ message: 'Column deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to delete column' });
    }
});
exports.default = router;
//# sourceMappingURL=projectColumns.js.map