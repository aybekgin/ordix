// SPDX-License-Identifier: AGPL-3.0-only

import { Router, Request, Response } from 'express';
import { ProjectMemberService } from '../services/projectMemberService';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireProjectAccess, requireProjectEdit } from '../middleware/projectMiddleware';
import { ProjectPermission } from '../entities/ProjectMember';

const router = Router({ mergeParams: true }); // mergeParams to access :projectId from parent router
const projectMemberService = new ProjectMemberService();

// All routes require authentication and project access
router.use(authMiddleware);
router.use(requireProjectAccess);

/**
 * GET /api/projects/:projectId/members
 * Get all members of a project
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const projectId = (req as any).projectId; // Set by requireProjectAccess middleware

    const members = await projectMemberService.getProjectMembers(projectId);

    res.status(200).json(members);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch project members' });
  }
});

/**
 * POST /api/projects/:projectId/members
 * Add a user to project (requires OWNER or EDITOR permission)
 */
router.post('/', requireProjectEdit, async (req: Request, res: Response) => {
  try {
    const projectId = (req as any).projectId;
    const { userId, permission } = req.body;

    if (!userId) {
      res.status(400).json({ error: 'userId is required' });
      return;
    }

    // Validate permission if provided
    const memberPermission = permission || ProjectPermission.VIEWER;
    if (!Object.values(ProjectPermission).includes(memberPermission)) {
      res.status(400).json({ error: 'Invalid permission' });
      return;
    }

    const projectMember = await projectMemberService.addProjectMember(projectId, userId, memberPermission);

    res.status(201).json({
      message: 'User added to project successfully',
      projectMember,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to add user to project' });
  }
});

/**
 * PUT /api/projects/:projectId/members/:userId
 * Update user's permission in project (requires OWNER or EDITOR permission)
 */
router.put('/:userId', requireProjectEdit, async (req: Request, res: Response) => {
  try {
    const projectId = (req as any).projectId;
    const userId = req.params.userId as string;
    const { permission } = req.body;

    if (!permission) {
      res.status(400).json({ error: 'permission is required' });
      return;
    }

    if (!Object.values(ProjectPermission).includes(permission)) {
      res.status(400).json({ error: 'Invalid permission' });
      return;
    }

    const projectMember = await projectMemberService.updateMemberPermission(projectId, userId, permission);

    res.status(200).json({
      message: 'User permission updated successfully',
      projectMember,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to update user permission' });
  }
});

/**
 * DELETE /api/projects/:projectId/members/:userId
 * Remove user from project (requires OWNER or EDITOR permission)
 */
router.delete('/:userId', requireProjectEdit, async (req: Request, res: Response) => {
  try {
    const projectId = (req as any).projectId;
    const userId = req.params.userId as string;

    await projectMemberService.removeMember(projectId, userId);

    res.status(200).json({
      message: 'User removed from project successfully',
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to remove user from project' });
  }
});

export default router;
