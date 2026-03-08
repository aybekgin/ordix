"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const issueResponsibleService_1 = require("../services/issueResponsibleService");
const router = (0, express_1.Router)();
const service = new issueResponsibleService_1.IssueResponsibleService();
/**
 * POST /api/issues/:issueId/responsibles
 * Добавить пользователя в ответственные за issue
 */
router.post('/:issueId/responsibles', async (req, res) => {
    try {
        const { issueId } = req.params;
        const { user_id } = req.body;
        if (!user_id) {
            res.status(400).json({ error: 'user_id is required' });
            return;
        }
        const responsible = await service.addResponsible(issueId, user_id);
        res.status(201).json({
            message: 'Responsible user added successfully',
            responsible,
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to add responsible' });
    }
});
/**
 * GET /api/issues/:issueId/responsibles
 * Получить список ответственных за issue
 */
router.get('/:issueId/responsibles', async (req, res) => {
    try {
        const { issueId } = req.params;
        const responsibles = await service.getResponsibles(issueId);
        res.json(responsibles);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch responsibles' });
    }
});
/**
 * DELETE /api/issues/:issueId/responsibles/:userId
 * Удалить пользователя из ответственных
 */
router.delete('/:issueId/responsibles/:userId', async (req, res) => {
    try {
        const { issueId, userId } = req.params;
        const success = await service.removeResponsible(issueId, userId);
        if (!success) {
            res.status(404).json({ error: 'Responsible not found' });
            return;
        }
        res.json({ message: 'Responsible removed successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to remove responsible' });
    }
});
exports.default = router;
//# sourceMappingURL=issueResponsibles.js.map