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
 * REMOVED: GET /api/issues (security risk - exposed all issues without company filtering)
 * Use GET /api/issues/project/:projectId/with-updates instead to fetch issues scoped to a project
 */

/**
 * GET /api/issues/:id
 * Получить issue по ID
 * Query params: projectId (optional) - для фильтрации projectLinks
 * Requires: Access to at least one of the issue's projects
 */
router.get('/:id', canAccessIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const { projectId } = req.query as any;
    const issue = await issueService.getIssueById(id, projectId);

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
 * Query params: createdFrom, createdTo, dueFrom, dueTo (YYYY-MM-DD format)
 */
router.get('/project/:projectId/with-updates', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params as any;
    const { createdFrom, createdTo, dueFrom, dueTo } = req.query;

    const filters = {
      createdFrom: createdFrom as string | undefined,
      createdTo: createdTo as string | undefined,
      dueFrom: dueFrom as string | undefined,
      dueTo: dueTo as string | undefined,
    };

    const issues = await issueService.getIssuesByProjectWithUpdates(projectId, filters);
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
 * Логическое удаление issue (soft delete)
 * Requires: OWNER or EDITOR permission in at least one of the issue's projects
 */
router.delete('/:id', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const success = await issueService.softDeleteIssue(id);

    if (!success) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    res.json({ message: 'Issue deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete issue' });
  }
});

/**
 * POST /api/issues/:id/escalate
 * Escalate issue to parent project
 * Body (optional): { parent_project_data } - if creating new parent project
 * Requires: OWNER or EDITOR permission
 */
router.post('/:id/escalate', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const { parent_project_data } = req.body;

    if (!req.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const result = await issueService.escalateIssue(id, parent_project_data, req.userId);

    res.status(201).json({
      message: 'Issue escalated successfully',
      issueProject: result,
    });
  } catch (error: any) {
    // Return specific error codes for frontend handling
    if (error.message === 'NO_PARENT_PROJECT') {
      res.status(400).json({
        code: 'NO_PARENT_PROJECT',
        error: 'Project has no parent. Please create a parent project first.',
        currentProject: error.currentProject,
      });
      return;
    }
    if (error.message === 'ALREADY_ESCALATED') {
      res.status(400).json({
        code: 'ALREADY_ESCALATED',
        error: 'Issue is already escalated to the parent project',
      });
      return;
    }
    res.status(400).json({ error: error.message || 'Failed to escalate issue' });
  }
});

/**
 * POST /api/issues/:id/delegate
 * Delegate issue to child project
 * Body (optional): { child_project_id, child_project_data } - specify child or create new
 * Requires: OWNER or EDITOR permission
 */
router.post('/:id/delegate', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const { child_project_id, child_project_data } = req.body;

    if (!req.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const result = await issueService.delegateIssue(id, child_project_id, child_project_data, req.userId);

    res.status(201).json({
      message: 'Issue delegated successfully',
      issueProject: result,
    });
  } catch (error: any) {
    // Return specific error codes for frontend handling
    if (error.message === 'NO_CHILD_PROJECTS') {
      res.status(400).json({
        code: 'NO_CHILD_PROJECTS',
        error: 'Project has no child projects. Please create a child project or select one.',
        currentProject: error.currentProject,
        children: error.children,
      });
      return;
    }
    if (error.message === 'ALREADY_DELEGATED') {
      res.status(400).json({
        code: 'ALREADY_DELEGATED',
        error: 'Issue is already delegated to this child project',
      });
      return;
    }
    res.status(400).json({ error: error.message || 'Failed to delegate issue' });
  }
});

/**
 * POST /api/issues/:id/share
 * Share issue with another project (creates SHARED link)
 * Body: { target_project_id, target_project_code } - specify target by ID or CODE
 * Requires: OWNER or EDITOR permission
 */
router.post('/:id/share', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const { target_project_id, target_project_code } = req.body;

    const result = await issueService.shareIssue(id, target_project_id, target_project_code);

    res.status(201).json({
      message: 'Issue shared successfully',
      issueProject: result,
    });
  } catch (error: any) {
    // Return specific error codes for frontend handling
    if (error.message === 'ALREADY_SHARED') {
      res.status(400).json({
        code: 'ALREADY_SHARED',
        error: 'Issue is already shared with this project',
      });
      return;
    }
    if (error.message === 'Cannot share issue to its origin project') {
      res.status(400).json({
        code: 'CANNOT_SHARE_TO_ORIGIN',
        error: 'Cannot share issue to its origin project',
      });
      return;
    }
    if (error.message === 'Cannot share to project in different company') {
      res.status(400).json({
        code: 'DIFFERENT_COMPANY',
        error: 'Cannot share to project in different company',
      });
      return;
    }
    if (error.message === 'Target project not found') {
      res.status(404).json({
        code: 'PROJECT_NOT_FOUND',
        error: 'Target project not found',
      });
      return;
    }
    res.status(400).json({ error: error.message || 'Failed to share issue' });
  }
});

/**
 * Remove issue-project link
 * DELETE /api/issues/:id/projects/:projectId
 * Requires: OWNER or EDITOR permission
 */
router.delete('/:id/projects/:projectId', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id: issueId, projectId } = req.params as { id: string; projectId: string };

    await issueService.removeProjectLink(issueId, projectId);

    res.status(200).json({
      message: 'Project link removed successfully',
      success: true,
    });
  } catch (error: any) {
    // Return specific error codes for frontend handling
    if (error.message === 'LINK_NOT_FOUND') {
      res.status(404).json({
        code: 'LINK_NOT_FOUND',
        error: 'Link between issue and project not found',
      });
      return;
    }
    if (error.message === 'CANNOT_REMOVE_LAST_ORIGIN') {
      res.status(400).json({
        code: 'CANNOT_REMOVE_LAST_ORIGIN',
        error: 'Cannot remove the last ORIGIN project. Issue must have at least one origin project.',
      });
      return;
    }
    if (error.message === 'CANNOT_REMOVE_LAST_LINK') {
      res.status(400).json({
        code: 'CANNOT_REMOVE_LAST_LINK',
        error: 'Cannot remove the last project link. Issue must belong to at least one project.',
      });
      return;
    }
    if (error.message === 'MULTI_TENANCY_VIOLATION') {
      res.status(403).json({
        code: 'MULTI_TENANCY_VIOLATION',
        error: 'Cannot remove link from a different company',
      });
      return;
    }
    res.status(400).json({ error: error.message || 'Failed to remove project link' });
  }
});

/**
 * POST /api/issues/:id/mark-as-bug
 * Toggle issue as bug
 */
router.post('/:id/mark-as-bug', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as { id: string };

    const issue = await issueService.setIssueType(id, 'BUG');

    res.status(200).json({
      message: 'Issue marked as bug',
      issue,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to mark issue as bug' });
  }
});

/**
 * POST /api/issues/:id/mark-as-routine
 * Toggle issue as routine
 */
router.post('/:id/mark-as-routine', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as { id: string };

    const issue = await issueService.setIssueType(id, 'ROUTINE');

    res.status(200).json({
      message: 'Issue marked as routine',
      issue,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to mark issue as routine' });
  }
});

/**
 * POST /api/issues/:id/mark-as-regular
 * Set issue back to regular (toggle off bug/routine)
 */
router.post('/:id/mark-as-regular', canEditIssue, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as { id: string };

    const issue = await issueService.setIssueType(id, 'REGULAR');

    res.status(200).json({
      message: 'Issue marked as regular',
      issue,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to mark issue as regular' });
  }
});

export default router;
