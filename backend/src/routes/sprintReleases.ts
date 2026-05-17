// SPDX-License-Identifier: AGPL-3.0-only

import { Router, Request, Response } from 'express';
import { SprintService } from '../services/sprintService';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireProjectAccess, requireProjectEdit } from '../middleware/projectMiddleware';

const router = Router();
const sprintService = new SprintService();

// All routes require authentication
router.use(authMiddleware);

/**
 * GET /api/sprint-releases/project/:projectId
 * Get all sprint releases for a project
 * All users with project access can view sprint history
 */
router.get('/project/:projectId', requireProjectAccess, async (req: Request, res: Response) => {
  try {
    const projectId = req.params.projectId as string;

    const sprints = await sprintService.getSprintsByProject(projectId);

    res.json({
      message: 'Sprint releases retrieved successfully',
      sprints,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to retrieve sprint releases' });
  }
});

/**
 * GET /api/sprint-releases/:id
 * Get sprint release details with project info
 */
router.get('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;

    const sprint = await sprintService.getSprintById(id);

    if (!sprint) {
      res.status(404).json({ error: 'Sprint release not found' });
      return;
    }

    res.json({
      message: 'Sprint release retrieved successfully',
      sprint,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to retrieve sprint release' });
  }
});

/**
 * GET /api/sprint-releases/:id/issues
 * Get all issues for a sprint release
 * All users can view sprint issue history
 */
router.get('/:id/issues', authMiddleware, async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;

    // Verify sprint exists and user has access to its project
    const sprint = await sprintService.getSprintById(id);
    if (!sprint) {
      res.status(404).json({ error: 'Sprint release not found' });
      return;
    }

    // Check project access
    req.params.projectId = sprint.project_id;

    // Manually invoke requireProjectAccess middleware
    await new Promise<void>((resolve, reject) => {
      requireProjectAccess(req, res, (err?: any) => {
        if (err) reject(err);
        else resolve();
      });
    });

    const sprintIssues = await sprintService.getSprintIssues(id as string);

    res.json({
      message: 'Sprint issues retrieved successfully',
      sprintIssues,
    });
  } catch (error: any) {
    if (!res.headersSent) {
      res.status(400).json({ error: error.message || 'Failed to retrieve sprint issues' });
    }
  }
});

/**
 * DELETE /api/sprint-releases/:id
 * Cancel release - restore completed issues and delete sprint release
 * Requires: ProjectPermission.OWNER or ProjectPermission.EDITOR
 */
router.delete('/:id', authMiddleware, async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;

    if (!req.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    // Verify sprint exists and get project_id
    const sprint = await sprintService.getSprintById(id);
    if (!sprint) {
      res.status(404).json({ error: 'Sprint release not found' });
      return;
    }

    // Check project access and edit permissions
    req.params.projectId = sprint.project_id;

    // Manually invoke requireProjectAccess and requireProjectEdit middleware
    await new Promise<void>((resolve, reject) => {
      requireProjectAccess(req, res, (err?: any) => {
        if (err) {
          reject(err);
        } else {
          requireProjectEdit(req, res, (err2?: any) => {
            if (err2) reject(err2);
            else resolve();
          });
        }
      });
    });

    await sprintService.cancelRelease(id as string, req.userId);

    res.json({
      message: 'Sprint release cancelled successfully',
    });
  } catch (error: any) {
    if (!res.headersSent) {
      res.status(400).json({ error: error.message || 'Failed to cancel release' });
    }
  }
});

export default router;
