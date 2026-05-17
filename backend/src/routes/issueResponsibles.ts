// SPDX-License-Identifier: AGPL-3.0-only

import { Router, Request, Response } from 'express';
import { IssueResponsibleService } from '../services/issueResponsibleService';
import { authMiddleware } from '../middleware/authMiddleware';
import { canAccessIssue, canEditIssue } from '../middleware/issueMiddleware';

const router = Router();
const service = new IssueResponsibleService();

// All routes require authentication
router.use(authMiddleware);

// Middleware wrapper to adapt :issueId to :id for issue middleware
const adaptIssueIdParam = (req: Request, res: Response, next: Function) => {
  if (req.params.issueId) {
    req.params.id = req.params.issueId;
  }
  next();
};

/**
 * POST /api/issues/:issueId/responsibles
 * Добавить пользователя в ответственные за issue
 * Requires EDIT permission on the issue
 */
router.post('/:issueId/responsibles', adaptIssueIdParam, canAccessIssue, canEditIssue, async (req: Request, res: Response) => {
  try {
    const { issueId } = req.params as any;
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
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to add responsible' });
  }
});

/**
 * GET /api/issues/:issueId/responsibles
 * Получить список ответственных за issue
 * Requires access to the issue
 */
router.get('/:issueId/responsibles', adaptIssueIdParam, canAccessIssue, async (req: Request, res: Response) => {
  try {
    const { issueId } = req.params as any;
    const responsibles = await service.getResponsibles(issueId);
    res.json(responsibles);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch responsibles' });
  }
});

/**
 * DELETE /api/issues/:issueId/responsibles/:userId
 * Удалить пользователя из ответственных
 * Requires EDIT permission on the issue
 */
router.delete('/:issueId/responsibles/:userId', adaptIssueIdParam, canAccessIssue, canEditIssue, async (req: Request, res: Response) => {
  try {
    const { issueId, userId } = req.params as any;
    const success = await service.removeResponsible(issueId, userId);

    if (!success) {
      res.status(404).json({ error: 'Responsible not found' });
      return;
    }

    res.json({ message: 'Responsible removed successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to remove responsible' });
  }
});

export default router;
