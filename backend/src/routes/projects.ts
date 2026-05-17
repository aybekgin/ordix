// SPDX-License-Identifier: AGPL-3.0-only

import { Router, Request, Response } from 'express';
import { ProjectService } from '../services/projectService';
import { CreateProjectDTO, UpdateProjectDTO } from '../dtos/ProjectDTO';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireProjectAccess, requireProjectEdit } from '../middleware/projectMiddleware';

const router = Router();
const projectService = new ProjectService();

// All routes require authentication
router.use(authMiddleware);

/**
 * POST /api/projects
 * Создать новый проект
 * Requires: User must be MEMBER or higher in the company (OWNER, ADMIN, MEMBER)
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, code, description, parent_id, company_id } = req.body;

    if (!name) {
      res.status(400).json({
        error: 'Name is required',
      });
      return;
    }

    // company_id required only for root projects (no parent_id)
    if (!parent_id && !company_id) {
      res.status(400).json({
        error: 'company_id is required for root projects',
      });
      return;
    }

    if (!req.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    // Determine company_id to check permissions
    let effectiveCompanyId = company_id;
    if (parent_id) {
      // For child projects, get company_id from parent
      const { Project } = await import('../entities/Project');
      const { AppDataSource } = await import('../config/database');
      const projectRepo = AppDataSource.getRepository(Project);
      const parent = await projectRepo.findOne({ where: { id: parent_id } });
      if (!parent) {
        res.status(400).json({ error: 'Parent project not found' });
        return;
      }
      effectiveCompanyId = parent.company_id;
    }

    // Check if user has CREATE_PROJECT permission in company
    // OWNER, ADMIN, MEMBER can create projects. VIEWER cannot.
    const { AppDataSource } = await import('../config/database');
    const { CompanyUser, CompanyRole } = await import('../entities/CompanyUser');
    const companyUserRepo = AppDataSource.getRepository(CompanyUser);

    const companyUser = await companyUserRepo.findOne({
      where: {
        company_id: effectiveCompanyId,
        user_id: req.userId,
      },
    });

    if (!companyUser) {
      res.status(403).json({ error: 'Access denied. You are not a member of this company.' });
      return;
    }

    // VIEWER cannot create projects
    if (companyUser.role === CompanyRole.VIEWER) {
      res.status(403).json({
        error: 'Access denied. VIEWER role cannot create projects. Required role: MEMBER or higher.'
      });
      return;
    }

    const dto: CreateProjectDTO = {
      name,
      code: code || undefined,
      description: description || null,
      parent_id: parent_id || null,
      company_id: company_id || undefined
    };
    const project = await projectService.createProject(dto, req.userId);

    res.status(201).json({
      message: 'Project created successfully',
      project,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to create project' });
  }
});

/**
 * GET /api/projects
 * Получить все проекты
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const projects = await projectService.getAllProjects();
    res.json(projects);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch projects' });
  }
});

/**
 * GET /api/projects/by-code/:code
 * Получить проект по коду - требует доступ к проекту
 */
router.get('/by-code/:code', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { code } = req.params as any;
    const project = await projectService.getProjectByCode(code);

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    if (!project.company_id) {
      res.status(403).json({ error: 'Project is not associated with any company' });
      return;
    }

    // Check if user has access to this project.
    // Hybrid model: CompanyRole OWNER/ADMIN auto-grants access on all company projects;
    // MEMBER/VIEWER need explicit ProjectMember row.
    const { AppDataSource } = await import('../config/database');
    const { CompanyUser, CompanyRole } = await import('../entities/CompanyUser');
    const { ProjectMember } = await import('../entities/ProjectMember');

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);
    const companyUser = await companyUserRepo.findOne({
      where: {
        company_id: project.company_id,
        user_id: req.userId,
      },
    });

    if (!companyUser) {
      res.status(403).json({ error: 'Access denied to this project' });
      return;
    }

    if (companyUser.role !== CompanyRole.OWNER && companyUser.role !== CompanyRole.ADMIN) {
      const projectMemberRepo = AppDataSource.getRepository(ProjectMember);
      const membership = await projectMemberRepo.findOne({
        where: {
          project_id: project.id,
          user_id: req.userId,
        },
      });

      if (!membership) {
        res.status(403).json({ error: 'Access denied to this project' });
        return;
      }
    }

    res.json(project);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch project' });
  }
});

/**
 * GET /api/projects/:id
 * Получить проект по ID - требует доступ к проекту
 */
router.get('/:id', requireProjectAccess, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const project = await projectService.getProjectById(id);

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    res.json(project);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch project' });
  }
});

/**
 * GET /api/projects/:id/children
 * Получить дочерние проекты - требует доступ к проекту
 */
router.get('/:id/children', requireProjectAccess, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const children = await projectService.getChildren(id);
    res.json(children);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch child projects' });
  }
});

/**
 * PUT /api/projects/:id
 * Обновить проект - требует EDIT права
 */
router.put('/:id', requireProjectAccess, requireProjectEdit, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const dto: UpdateProjectDTO = req.body;

    const project = await projectService.updateProject(id, dto);

    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    res.json({
      message: 'Project updated successfully',
      project,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update project' });
  }
});

/**
 * DELETE /api/projects/:id
 * Удалить проект - требует OWNER/ADMIN компании или OWNER проекта
 */
router.delete('/:id', requireProjectAccess, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const companyRole = (req as any).companyRole;
    const projectPermission = (req as any).projectPermission;

    // Import CompanyRole and ProjectPermission
    const { CompanyRole } = await import('../entities/CompanyUser');
    const { ProjectPermission } = await import('../entities/ProjectMember');

    // Only OWNER/ADMIN of company or OWNER of project can delete
    const canDelete =
      companyRole === CompanyRole.OWNER ||
      companyRole === CompanyRole.ADMIN ||
      projectPermission === ProjectPermission.OWNER;

    if (!canDelete) {
      res.status(403).json({
        error: 'Access denied. Only company OWNER/ADMIN or project OWNER can delete projects.'
      });
      return;
    }

    const success = await projectService.deleteProject(id);

    if (!success) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    res.json({ message: 'Project deleted successfully' });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to delete project' });
  }
});

/**
 * POST /api/projects/:id/release-sprint
 * Выпустить релиз - создать sprint_release и связать вопросы
 * Requires EDITOR or higher
 */
router.post('/:id/release-sprint', requireProjectAccess, requireProjectEdit, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const userId = req.userId;

    if (!userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const { SprintService } = await import('../services/sprintService');
    const sprintService = new SprintService();

    const sprintRelease = await sprintService.releaseSprint(id, userId);

    res.status(201).json({
      message: 'Sprint released successfully',
      sprint: sprintRelease,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to release sprint' });
  }
});

/**
 * GET /api/projects/tree/all?companyIds=id1,id2,id3
 * Получить полное дерево проектов с опциональной фильтрацией по компаниям
 * Returns projects with user permissions for each project
 */
router.get('/tree/all', async (req: Request, res: Response) => {
  try {
    const { companyIds } = req.query;
    let companyIdArray: string[] | undefined;

    if (companyIds && typeof companyIds === 'string') {
      companyIdArray = companyIds.split(',').filter(id => id.trim());
    }

    const userId = req.userId || req.ordixUser?.id;
    if (!userId) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // Get all projects (filtered by company if specified)
    const allProjects = await projectService.getProjectTree(companyIdArray);

    // Filter projects based on user permissions:
    // 1. User is OWNER/ADMIN in company -> sees all company projects
    // 2. User is MEMBER/VIEWER in company -> sees only projects where explicitly added
    const { AppDataSource } = await import('../config/database');
    const { CompanyUser, CompanyRole } = await import('../entities/CompanyUser');
    const { ProjectMember, ProjectPermission } = await import('../entities/ProjectMember');

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);
    const projectMemberRepo = AppDataSource.getRepository(ProjectMember);

    // Get user's company roles
    const companyMemberships = await companyUserRepo.find({
      where: { user_id: userId }
    });

    // Build company role map
    const companyRoleMap = new Map<string, typeof CompanyRole[keyof typeof CompanyRole]>();
    companyMemberships.forEach(cu => {
      companyRoleMap.set(cu.company_id, cu.role);
    });

    // Get companies where user is OWNER or ADMIN
    const adminCompanyIds = companyMemberships
      .filter(cu => cu.role === CompanyRole.OWNER || cu.role === CompanyRole.ADMIN)
      .map(cu => cu.company_id);

    // Get project memberships
    const projectMemberships = await projectMemberRepo.find({
      where: { user_id: userId }
    });

    const projectPermissionMap = new Map<string, typeof ProjectPermission[keyof typeof ProjectPermission]>();
    projectMemberships.forEach(pm => {
      projectPermissionMap.set(pm.project_id, pm.permission);
    });

    // Get all project owners (members with OWNER permission)
    const { User } = await import('../entities/User');
    const allOwners = await projectMemberRepo.find({
      where: { permission: ProjectPermission.OWNER },
      relations: ['user']
    });

    // Build owner map: project_id -> owner info
    const ownerMap = new Map<string, { owner_id: string; owner_name: string }>();
    allOwners.forEach(pm => {
      if (pm.user) {
        ownerMap.set(pm.project_id, {
          owner_id: pm.user.id,
          owner_name: pm.user.name
        });
      }
    });

    // Filter and enrich projects with user permissions
    const accessibleProjects = allProjects
      .filter(project => {
        // Company admin sees all projects in their companies
        if (adminCompanyIds.includes(project.company_id)) {
          return true;
        }
        // Otherwise, only projects where user is explicitly a member
        return projectPermissionMap.has(project.id);
      })
      .map(project => {
        const companyRole = companyRoleMap.get(project.company_id);
        let projectPermission: typeof ProjectPermission[keyof typeof ProjectPermission];

        // Determine effective project permission
        if (companyRole === CompanyRole.OWNER || companyRole === CompanyRole.ADMIN) {
          projectPermission = ProjectPermission.OWNER;
        } else {
          projectPermission = projectPermissionMap.get(project.id) || ProjectPermission.VIEWER;
        }

        const ownerInfo = ownerMap.get(project.id);
        return {
          ...project,
          owner_id: ownerInfo?.owner_id || null,
          owner_name: ownerInfo?.owner_name || null,
          userPermissions: {
            companyRole,
            projectPermission,
            canEdit: projectPermission === ProjectPermission.OWNER || projectPermission === ProjectPermission.EDITOR,
            canDelete: companyRole === CompanyRole.OWNER || companyRole === CompanyRole.ADMIN || projectPermission === ProjectPermission.OWNER,
            canManageMembers: companyRole === CompanyRole.OWNER || companyRole === CompanyRole.ADMIN || projectPermission === ProjectPermission.OWNER,
          }
        };
      });

    res.json(accessibleProjects);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch project tree' });
  }
});

/**
 * GET /api/projects/:id/children
 * Получить дочерние проекты
 */
router.get('/:id/children', async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const children = await projectService.getChildren(id);
    res.json(children);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch children' });
  }
});

/**
 * GET /api/projects/:id/path
 * Получить полный путь проекта (предки)
 */
router.get('/:id/path', async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const path = await projectService.getProjectPath(id);
    res.json(path);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch project path' });
  }
});

export default router;
