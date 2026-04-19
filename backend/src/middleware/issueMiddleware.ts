import { Request, Response, NextFunction } from 'express';
import { AppDataSource } from '../config/database';
import { Issue } from '../entities/Issue';
import { IssueProject } from '../entities/IssueProject';
import { Project } from '../entities/Project';
import { CompanyUser, CompanyRole } from '../entities/CompanyUser';
import { ProjectMember, ProjectPermission } from '../entities/ProjectMember';
import { TaskStatusUpdate } from '../entities/TaskStatusUpdate';

/**
 * Middleware to check if user can create issue in a project
 * Checks project_id from request body
 * Requires: OWNER, EDITOR, or CONTRIBUTOR permission in the project
 */
export const canCreateIssue = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const projectId = req.body.project_id;

    if (!projectId) {
      res.status(400).json({ error: 'project_id is required' });
      return;
    }

    // Get project with company info
    const projectRepo = AppDataSource.getRepository(Project);
    const project = await projectRepo.findOne({
      where: { id: projectId },
    });

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    if (!project.company_id) {
      res.status(403).json({ error: 'Project is not associated with any company' });
      return;
    }

    // Check company membership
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

    // Company OWNER/ADMIN can create issues in any project
    if (companyUser.role === CompanyRole.OWNER || companyUser.role === CompanyRole.ADMIN) {
      next();
      return;
    }

    // For MEMBER/VIEWER, check ProjectMember permissions
    const projectMemberRepo = AppDataSource.getRepository(ProjectMember);
    const projectMember = await projectMemberRepo.findOne({
      where: {
        project_id: projectId,
        user_id: req.userId,
      },
    });

    if (!projectMember) {
      res.status(403).json({
        error: 'Access denied. You need OWNER, EDITOR, or CONTRIBUTOR permission to create issues in this project.'
      });
      return;
    }

    // Check if user has CREATE_ISSUE permission (OWNER, EDITOR, CONTRIBUTOR)
    const canCreate = [
      ProjectPermission.OWNER,
      ProjectPermission.EDITOR,
      ProjectPermission.CONTRIBUTOR,
    ].includes(projectMember.permission);

    if (!canCreate) {
      res.status(403).json({
        error: 'Access denied. VIEWER role cannot create issues. Required permission: CONTRIBUTOR or higher.'
      });
      return;
    }

    next();
  } catch (error) {
    console.error('Issue creation permission check error:', error);
    res.status(500).json({ error: 'Failed to verify permissions' });
  }
};

/**
 * Middleware to check if user can access an issue
 * Checks :id param and verifies access through issue's projects
 */
export const canAccessIssue = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const issueId = req.params.id as string;

    if (!issueId || typeof issueId !== 'string') {
      res.status(400).json({ error: 'Issue ID is required' });
      return;
    }

    // Get issue with its project links
    const issueProjectRepo = AppDataSource.getRepository(IssueProject);
    const issueProjects = await issueProjectRepo.find({
      where: { issue_id: issueId as string },
      relations: ['project'],
    });

    if (issueProjects.length === 0) {
      res.status(404).json({ error: 'Issue not found or not linked to any project' });
      return;
    }

    // Check if user has access to at least one of the issue's projects
    const companyUserRepo = AppDataSource.getRepository(CompanyUser);

    for (const issueProject of issueProjects) {
      const project = issueProject.project;

      if (!project.company_id) continue;

      // Check if user is in the company
      const companyUser = await companyUserRepo.findOne({
        where: {
          company_id: project.company_id,
          user_id: req.userId,
        },
      });

      if (companyUser) {
        // User has access through company membership
        // All company members (including VIEWER) can view issues
        next();
        return;
      }
    }

    res.status(403).json({ error: 'Access denied. You do not have access to this issue.' });
  } catch (error) {
    console.error('Issue access check error:', error);
    res.status(500).json({ error: 'Failed to verify access' });
  }
};

/**
 * Middleware to check if user can edit/delete an issue
 * Requires: OWNER or EDITOR permission in at least one of the issue's projects
 */
export const canEditIssue = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const issueId = req.params.id as string;

    if (!issueId || typeof issueId !== 'string') {
      res.status(400).json({ error: 'Issue ID is required' });
      return;
    }

    // Get issue with its project links
    const issueProjectRepo = AppDataSource.getRepository(IssueProject);
    const issueProjects = await issueProjectRepo.find({
      where: { issue_id: issueId as string },
      relations: ['project'],
    });

    if (issueProjects.length === 0) {
      res.status(404).json({ error: 'Issue not found' });
      return;
    }

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);
    const projectMemberRepo = AppDataSource.getRepository(ProjectMember);

    // Check each project
    for (const issueProject of issueProjects) {
      const project = issueProject.project;

      if (!project.company_id) continue;

      // Check company membership
      const companyUser = await companyUserRepo.findOne({
        where: {
          company_id: project.company_id,
          user_id: req.userId,
        },
      });

      if (!companyUser) continue;

      // Company OWNER/ADMIN can edit
      if (companyUser.role === CompanyRole.OWNER || companyUser.role === CompanyRole.ADMIN) {
        next();
        return;
      }

      // Check project-level permissions
      const projectMember = await projectMemberRepo.findOne({
        where: {
          project_id: project.id,
          user_id: req.userId,
        },
      });

      if (projectMember) {
        // OWNER or EDITOR can edit issues
        const canEdit = [
          ProjectPermission.OWNER,
          ProjectPermission.EDITOR,
        ].includes(projectMember.permission);

        if (canEdit) {
          next();
          return;
        }
      }
    }

    res.status(403).json({
      error: 'Access denied. You need OWNER or EDITOR permission to edit this issue.'
    });
  } catch (error) {
    console.error('Issue edit permission check error:', error);
    res.status(500).json({ error: 'Failed to verify permissions' });
  }
};

/**
 * Middleware to check if user can add comments to an issue
 * Requires: OWNER, EDITOR, or CONTRIBUTOR permission in at least one of the issue's projects
 * Accepts issue_id from req.body (for POST requests) or req.params.id (for other requests)
 */
export const canAddCommentToIssue = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    // Accept issue_id from body (POST /api/task-status) or params (other routes)
    const issueId = (req.body.issue_id || req.params.id) as string;

    if (!issueId || typeof issueId !== 'string') {
      res.status(400).json({ error: 'Issue ID is required' });
      return;
    }

    // Get issue with its project links
    const issueProjectRepo = AppDataSource.getRepository(IssueProject);
    const issueProjects = await issueProjectRepo.find({
      where: { issue_id: issueId as string },
      relations: ['project'],
    });

    if (issueProjects.length === 0) {
      res.status(404).json({ error: 'Issue not found or not linked to any project' });
      return;
    }

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);
    const projectMemberRepo = AppDataSource.getRepository(ProjectMember);

    // Check each project
    for (const issueProject of issueProjects) {
      const project = issueProject.project;

      if (!project.company_id) continue;

      // Check company membership
      const companyUser = await companyUserRepo.findOne({
        where: {
          company_id: project.company_id,
          user_id: req.userId,
        },
      });

      if (!companyUser) continue;

      // Company OWNER/ADMIN can add comments
      if (companyUser.role === CompanyRole.OWNER || companyUser.role === CompanyRole.ADMIN) {
        next();
        return;
      }

      // Check project-level permissions for MEMBER/VIEWER
      const projectMember = await projectMemberRepo.findOne({
        where: {
          project_id: project.id,
          user_id: req.userId,
        },
      });

      if (projectMember) {
        // OWNER, EDITOR, or CONTRIBUTOR can add comments
        const canAddComment = [
          ProjectPermission.OWNER,
          ProjectPermission.EDITOR,
          ProjectPermission.CONTRIBUTOR,
        ].includes(projectMember.permission);

        if (canAddComment) {
          next();
          return;
        }
      }
    }

    res.status(403).json({
      error: 'Access denied. You need OWNER, EDITOR, or CONTRIBUTOR permission to add comments to this issue.'
    });
  } catch (error) {
    console.error('Issue comment permission check error:', error);
    res.status(500).json({ error: 'Failed to verify permissions' });
  }
};

/**
 * Middleware to check if user can edit/delete a comment (TaskStatusUpdate)
 * Requires: User must have at least CONTRIBUTOR permission AND be the comment author,
 *           OR have OWNER/EDITOR permission (can modify any comments)
 * VIEWER permission is NOT allowed to modify comments at all
 * Used for PUT/DELETE /api/task-status/:id routes
 */
export const canModifyComment = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const commentId = req.params.id as string;

    if (!commentId || typeof commentId !== 'string') {
      res.status(400).json({ error: 'Comment ID is required' });
      return;
    }

    // Get the comment with its issue
    const taskStatusRepo = AppDataSource.getRepository(TaskStatusUpdate);
    const comment = await taskStatusRepo.findOne({
      where: { id: commentId },
      relations: ['issue'],
    });

    if (!comment) {
      res.status(404).json({ error: 'Comment not found' });
      return;
    }

    // Get the issue's projects to check permissions
    const issueProjectRepo = AppDataSource.getRepository(IssueProject);
    const issueProjects = await issueProjectRepo.find({
      where: { issue_id: comment.issue_id },
      relations: ['project'],
    });

    if (issueProjects.length === 0) {
      res.status(404).json({ error: 'Issue not found or not linked to any project' });
      return;
    }

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);
    const projectMemberRepo = AppDataSource.getRepository(ProjectMember);

    const isAuthor = comment.author_id === req.userId;

    // Check permissions in each project
    for (const issueProject of issueProjects) {
      const project = issueProject.project;

      if (!project.company_id) continue;

      // Check company membership
      const companyUser = await companyUserRepo.findOne({
        where: {
          company_id: project.company_id,
          user_id: req.userId,
        },
      });

      if (!companyUser) continue;

      // Company OWNER/ADMIN can modify any comments
      if (companyUser.role === CompanyRole.OWNER || companyUser.role === CompanyRole.ADMIN) {
        next();
        return;
      }

      // Check project-level permissions
      const projectMember = await projectMemberRepo.findOne({
        where: {
          project_id: project.id,
          user_id: req.userId,
        },
      });

      if (projectMember) {
        // VIEWER cannot modify ANY comments (even their own)
        if (projectMember.permission === ProjectPermission.VIEWER) {
          res.status(403).json({
            error: 'Access denied. VIEWER permission does not allow modifying comments.'
          });
          return;
        }

        // OWNER or EDITOR can modify any comments in their projects
        if (
          projectMember.permission === ProjectPermission.OWNER ||
          projectMember.permission === ProjectPermission.EDITOR
        ) {
          next();
          return;
        }

        // CONTRIBUTOR can only modify their own comments
        if (projectMember.permission === ProjectPermission.CONTRIBUTOR && isAuthor) {
          next();
          return;
        }
      }
    }

    res.status(403).json({
      error: 'Access denied. You need appropriate permissions to modify this comment.'
    });
  } catch (error) {
    console.error('Comment modification permission check error:', error);
    res.status(500).json({ error: 'Failed to verify permissions' });
  }
};
