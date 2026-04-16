import { Router, Request, Response } from 'express';
import { IssueService } from '../services/issueService';
import { CreateIssueDTO, UpdateIssueDTO } from '../dtos/IssueDTO';
import { authMiddleware } from '../middleware/authMiddleware';
import { canCreateIssue, canAccessIssue, canEditIssue } from '../middleware/issueMiddleware';

const router = Router();
const issueService = new IssueService();

// All routes require authentication
router.use(authMiddleware);

/**
 * POST /api/issues
 * Создать новый issue
 * Requires: OWNER, EDITOR, or CONTRIBUTOR permission in the project
 */
router.post('/', canCreateIssue, async (req: Request, res: Response) => {
  try {
    const { project_id, name, due_date, assignee_id, parent_id, insert_after_id, insert_before_id } = req.body;

    if (!project_id || !name) {
      res.status(400).json({
        error: 'project_id and name are required',
      });
      return;
    }

    const dto: CreateIssueDTO = {
      project_id,
      name,
      due_date,
      assignee_id,
      parent_id,
      insert_after_id,
      insert_before_id,
    };

    const issue = await issueService.createIssue(dto);

    res.status(201).json({
      message: 'Issue created successfully',
      issue,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to create issue' });
  }
});

/**
 * GET /api/issues
 * Получить все issues
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const issues = await issueService.getAllIssues();
    res.json(issues);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch issues' });
  }
});

/**
 * GET /api/issues/:id
 * Получить issue по ID
 * Requires: Access to at least one of the issue's projects
 */
router.get('/:id', canAccessIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const issue = await issueService.getIssueById(id);

    if (!issue) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    res.json(issue);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch issue' });
  }
});

/**
 * GET /api/issues/:id/hierarchy
 * Получить задачу со всей её иерархией (рекурсивно)
 */
router.get('/:id/hierarchy', async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const issue = await issueService.getIssueWithHierarchy(id);

    if (!issue) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    res.json(issue);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch issue hierarchy' });
  }
});

/**
 * GET /api/issues/:parentId/children
 * Получить все вложенные задачи по ID родителя
 */
router.get('/:parentId/children', async (req: Request, res: Response) => {
  try {
    const { parentId } = req.params as any;
    const issues = await issueService.getChildrenIssues(parentId);
    res.json(issues);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch child issues' });
  }
});

/**
 * GET /api/issues/project/:projectId/with-updates
 * Получить issues проекта с их дневными обновлениями
 */
router.get('/project/:projectId/with-updates', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params as any;
    const issues = await issueService.getIssuesByProjectWithUpdates(projectId);
    res.json(issues);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch issues' });
  }
});

/**
 * GET /api/issues/project/:projectId
 * Получить issues проекта
 */
router.get('/project/:projectId', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params as any;
    const issues = await issueService.getIssuesByProject(projectId);
    res.json(issues);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch issues' });
  }
});

/**
 * GET /api/issues/assignee/:assigneeId
 * Получить issues исполнителя
 */
router.get('/assignee/:assigneeId', async (req: Request, res: Response) => {
  try {
    const { assigneeId } = req.params as any;
    const issues = await issueService.getIssuesByAssignee(assigneeId);
    res.json(issues);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch issues' });
  }
});

/**
 * PUT /api/issues/:id
 * Обновить issue
 * Requires: OWNER or EDITOR permission in at least one of the issue's projects
 */
router.put('/:id', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const dto: UpdateIssueDTO = req.body;

    const issue = await issueService.updateIssue(id, dto);

    if (!issue) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    res.json({
      message: 'Issue updated successfully',
      issue,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update issue' });
  }
});

/**
 * GET /api/issues/project/:projectId/root
 * Получить только задачи верхнего уровня проекта (без родителей)
 */
router.get('/project/:projectId/root', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params as any;
    const issues = await issueService.getRootIssuesByProject(projectId);
    res.json(issues);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch root issues' });
  }
});

/**
 * PATCH /api/issues/:projectId/:issueId/order
 * Обновить порядок отображения issue в проекте
 * Принимает либо new_position (числовой индекс), либо insert_before_id (ID задачи перед которой вставить)
 */
router.patch('/:projectId/:issueId/order', async (req: Request, res: Response) => {
  try {
    const { projectId, issueId } = req.params as any;
    const { new_position, insert_before_id } = req.body;

    // Поддерживаем оба формата для обратной совместимости
    if (insert_before_id) {
      // Новый формат: передан ID задачи перед которой нужно вставить
      await issueService.updateIssueOrderByInsertBefore(projectId, issueId, insert_before_id);
    } else if (new_position !== undefined && new_position >= 0) {
      // Старый формат: передана позиция
      await issueService.updateIssueOrder(projectId, issueId, new_position);
    } else {
      res.status(400).json({
        error: 'Either new_position or insert_before_id is required',
      });
      return;
    }

    res.json({ message: 'Issue order updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update issue order' });
  }
});

/**
 * DELETE /api/issues/:id
 * Удалить issue
 * Requires: OWNER or EDITOR permission in at least one of the issue's projects
 */
router.delete('/:id', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const success = await issueService.deleteIssue(id);

    if (!success) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    res.json({ message: 'Issue deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete issue' });
  }
});

export default router;
