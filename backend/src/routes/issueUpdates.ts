// SPDX-License-Identifier: AGPL-3.0-only

import { Router, Request, Response } from 'express';
import { IssueUpdateService } from '../services/issueUpdateService';
import { authMiddleware } from '../middleware/authMiddleware';
import { canAddCommentToIssue, canModifyComment } from '../middleware/issueMiddleware';
import {
  CreateIssueUpdateDTO,
  UpdateIssueUpdateDTO,
  StatusTypeDTO,
} from '../dtos/IssueUpdateDTO';

const router = Router();
const updateService = new IssueUpdateService();

// All routes require authentication
router.use(authMiddleware);

/**
 * POST /api/updates
 * Добавить новое обновление для issue на конкретную дату
 * Requires: OWNER, EDITOR, or CONTRIBUTOR permission on the issue's project
 */
router.post('/', canAddCommentToIssue, async (req: Request, res: Response) => {
  try {
    const { issue_id, comment, status_type, date, responsible_id, due_date, project_id } = req.body;

    // Use authenticated user as author
    const author_id = req.userId;

    if (!author_id) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    console.log('[IssueUpdate POST] Received payload:', {
      issue_id,
      author_id,
      project_id,
      comment,
      status_type,
      date,
      responsible_id,
      due_date,
      receivedAt: new Date().toISOString(),
    });

    if (!issue_id || !comment) {
      res.status(400).json({
        error: 'issue_id and comment are required',
      });
      return;
    }

    // Валидация status_type только если он предоставлен
    if (status_type && !Object.values(StatusTypeDTO).includes(status_type)) {
      res.status(400).json({
        error: `status_type must be one of: ${Object.values(StatusTypeDTO).join(', ')}`,
      });
      return;
    }

    const dto: CreateIssueUpdateDTO = {
      issue_id,
      author_id,
      project_id, // ID проекта, в котором создан апдейт
      comment,
      status_type,
      date, // опциональная дата (ДД.ММ.ГГГГ формат)
      responsible_id, // опциональный ID ответственного
      due_date, // опциональный срок в формате YYYY-MM-DD
    };

    const update = await updateService.createUpdate(dto);

    console.log('[IssueUpdate POST] Response:', update);

    res.status(201).json({
      message: 'Issue update created successfully',
      update,
    });
  } catch (error: any) {
    console.error('[IssueUpdate POST] Error:', error);

    // Handle routine issue without responsibles error
    if (error.message === 'ROUTINE_NO_RESPONSIBLES') {
      res.status(400).json({
        code: 'ROUTINE_NO_RESPONSIBLES',
        error: 'Routine issue must have responsibles assigned before creating updates',
      });
      return;
    }

    res.status(500).json({ error: error.message || 'Failed to create issue update' });
  }
});

/**
 * GET /api/updates/:issueId
 * Получить всю историю обновлений issue
 */
router.get('/:issueId', async (req: Request, res: Response) => {
  try {
    const { issueId } = req.params as any;
    const updates = await updateService.getIssueUpdates(issueId);
    res.json(updates);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch update history' });
  }
});

/**
 * GET /api/updates/:issueId/today
 * Получить обновление issue за сегодня
 */
router.get('/:issueId/today', async (req: Request, res: Response) => {
  try {
    const { issueId } = req.params as any;
    const update = await updateService.getTodayUpdate(issueId);

    if (!update) {
      res.status(404).json({ error: 'No update for today' });
      return;
    }

    res.json(update);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch today update' });
  }
});

/**
 * PUT /api/updates/:id
 * Обновить обновление
 * Requires: User must be update author OR have OWNER/EDITOR permission
 */
router.put('/:id', canModifyComment, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const dto: UpdateIssueUpdateDTO = req.body;

    console.log('[IssueUpdate PUT] Received update:', { id, dto });

    const update = await updateService.updateUpdate(id, dto);

    console.log('[IssueUpdate PUT] Updated:', update);

    if (!update) {
      res.status(404).json({ error: 'Update not found' });
      return;
    }

    res.json({
      message: 'Update updated successfully',
      update,
    });
  } catch (error: any) {
    console.error('[IssueUpdate PUT] Error:', error);
    res.status(500).json({ error: error.message || 'Failed to update' });
  }
});

/**
 * DELETE /api/updates/:id
 * Удалить обновление
 * Requires: User must be update author OR have OWNER/EDITOR permission
 */
router.delete('/:id', canModifyComment, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const success = await updateService.deleteUpdate(id);

    if (!success) {
      res.status(404).json({ error: 'Update not found' });
      return;
    }

    res.json({ message: 'Update deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete update' });
  }
});

export default router;
