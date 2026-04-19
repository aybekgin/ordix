import { Router, Request, Response } from 'express';
import { TaskStatusService } from '../services/taskStatusService';
import { authMiddleware } from '../middleware/authMiddleware';
import { canAddCommentToIssue, canModifyComment } from '../middleware/issueMiddleware';
import {
  CreateTaskStatusUpdateDTO,
  UpdateTaskStatusUpdateDTO,
  StatusTypeDTO,
} from '../dtos/TaskStatusUpdateDTO';

const router = Router();
const statusService = new TaskStatusService();

// All routes require authentication
router.use(authMiddleware);

/**
 * POST /api/task-status
 * Добавить новый статус update для issue на конкретную дату
 * Requires: OWNER, EDITOR, or CONTRIBUTOR permission on the issue's project
 */
router.post('/', canAddCommentToIssue, async (req: Request, res: Response) => {
  try {
    const { issue_id, comment, status_type, date, responsible_id, due_date } = req.body;

    // Use authenticated user as author
    const author_id = req.userId;

    if (!author_id) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    console.log('[TaskStatus POST] Received payload:', {
      issue_id,
      author_id,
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

    const dto: CreateTaskStatusUpdateDTO = {
      issue_id,
      author_id,
      comment,
      status_type,
      date, // опциональная дата (ДД.ММ.ГГГГ формат)
      responsible_id, // опциональный ID ответственного
      due_date, // опциональный срок в формате YYYY-MM-DD
    };

    const status = await statusService.createTaskStatus(dto);

    console.log('[TaskStatus POST] Response:', status);

    res.status(201).json({
      message: 'Issue status updated successfully',
      status,
    });
  } catch (error: any) {
    console.error('[TaskStatus POST] Error:', error);
    res.status(500).json({ error: error.message || 'Failed to update issue status' });
  }
});

/**
 * GET /api/task-status/:issueId
 * Получить всю историю статусов issue
 */
router.get('/:issueId', async (req: Request, res: Response) => {
  try {
    const { issueId } = req.params as any;
    const statuses = await statusService.getIssueStatusHistory(issueId);
    res.json(statuses);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch status history' });
  }
});

/**
 * GET /api/task-status/:issueId/today
 * Получить статус issue за сегодня
 */
router.get('/:issueId/today', async (req: Request, res: Response) => {
  try {
    const { issueId } = req.params as any;
    const status = await statusService.getTodayIssueStatus(issueId);

    if (!status) {
      res.status(404).json({ error: 'No status update for today' });
      return;
    }

    res.json(status);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch today status' });
  }
});

/**
 * PUT /api/task-status/:id
 * Обновить статус
 * Requires: User must be comment author OR have OWNER/EDITOR permission
 */
router.put('/:id', canModifyComment, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const dto: UpdateTaskStatusUpdateDTO = req.body;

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
  } catch (error: any) {
    console.error('[TaskStatus PUT] Error:', error);
    res.status(500).json({ error: error.message || 'Failed to update status' });
  }
});

/**
 * DELETE /api/task-status/:id
 * Удалить статус
 * Requires: User must be comment author OR have OWNER/EDITOR permission
 */
router.delete('/:id', canModifyComment, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const success = await statusService.deleteTaskStatus(id);

    if (!success) {
      res.status(404).json({ error: 'Status not found' });
      return;
    }

    res.json({ message: 'Status deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete status' });
  }
});

export default router;
