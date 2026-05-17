// SPDX-License-Identifier: AGPL-3.0-only

import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/database';
import { ProjectMember, ProjectPermission } from '../entities/ProjectMember';
import { CompanyUser, CompanyRole } from '../entities/CompanyUser';
import { Project } from '../entities/Project';

export const requireProjectAccess = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const projectId = req.params.projectId || req.params.id || req.body.project_id;

    if (!projectId) {
      res.status(400).json({ error: 'Project ID is required' });
      return;
    }

    const projectRepo = AppDataSource.getRepository(Project);
    const project = await projectRepo.findOne({
      where: { id: projectId },
      relations: ['company'],
    });

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    if (!project.company_id) {
      res.status(403).json({ error: 'Project is not associated with any company' });
      return;
    }

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);
    const companyUser = await companyUserRepo.findOne({
      where: {
        company_id: project.company_id,
        user_id: req.userId,
      },
    });

    if (!companyUser) {
      res.status(403).json({ error: 'Access denied. You are not a member of this project\'s company.' });
      return;
    }

    // Hybrid permission model: Company-level roles influence project permissions
    //
    // IMPORTANT DESIGN DECISION:
    // - CompanyRole.OWNER and CompanyRole.ADMIN both receive ProjectPermission.OWNER on all company projects
    // - This allows company administrators to manage all projects without explicit project membership
    // - The difference between OWNER and ADMIN is enforced at the company level (see companyMiddleware.ts):
    //   * OWNER: Can delete company, reset passwords, access /api/admin routes
    //   * ADMIN: Cannot delete company or access critical admin functions
    // - Both can fully manage projects, issues, and project members
    // - CompanyRole.MEMBER and CompanyRole.VIEWER must have explicit ProjectMember entries
    //   * If no ProjectMember exists, they default to ProjectPermission.VIEWER (read-only)
    if (companyUser.role === CompanyRole.OWNER || companyUser.role === CompanyRole.ADMIN) {
      (req as any).projectPermission = ProjectPermission.OWNER;
      (req as any).projectId = projectId;
      (req as any).companyRole = companyUser.role;
      next();
      return;
    }

    // For MEMBER/VIEWER, check ProjectMember table for explicit permissions
    const projectMemberRepo = AppDataSource.getRepository(ProjectMember);
    const projectMember = await projectMemberRepo.findOne({
      where: {
        project_id: projectId,
        user_id: req.userId,
      },
    });

    if (companyUser.role === CompanyRole.VIEWER || companyUser.role === CompanyRole.MEMBER) {
      // If explicit ProjectMember exists, use that permission; otherwise default to VIEWER
      (req as any).projectPermission = projectMember ? projectMember.permission : ProjectPermission.VIEWER;
      (req as any).projectId = projectId;
      (req as any).companyRole = companyUser.role;
      next();
      return;
    }

    res.status(403).json({ error: 'Access denied. You do not have permission to access this project.' });
  } catch (error) {
    console.error('Project access middleware error:', error);
    res.status(500).json({ error: 'Failed to verify project access' });
  }
};

export const requireProjectPermission = (allowedPermissions: ProjectPermission[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const userPermission = (req as any).projectPermission as ProjectPermission;

    if (!userPermission) {
      res.status(401).json({ error: 'Project permission not found. Use requireProjectAccess middleware first.' });
      return;
    }

    if (!allowedPermissions.includes(userPermission)) {
      res.status(403).json({
        error: `Access denied. Required permission: ${allowedPermissions.join(' or ')}. Your permission: ${userPermission}`,
      });
      return;
    }

    next();
  };
};

export const requireProjectEdit = requireProjectPermission([ProjectPermission.OWNER, ProjectPermission.EDITOR]);
export const requireCreateIssue = requireProjectPermission([ProjectPermission.OWNER, ProjectPermission.EDITOR, ProjectPermission.CONTRIBUTOR]);
export const requireAddComment = requireProjectPermission([ProjectPermission.OWNER, ProjectPermission.EDITOR, ProjectPermission.CONTRIBUTOR]);
