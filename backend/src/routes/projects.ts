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
    const { name, code, manager_id, description, parent_id, company_id } = req.body;

    if (!name || !manager_id) {
      res.status(400).json({
        error: 'Name and manager_id are required',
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
      manager_id,
      description: description || null,
      parent_id: parent_id || null,
      company_id: company_id || undefined
    };
    const project = await projectService.createProject(dto);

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
 * GET /api/projects/manager/:managerId
 * Получить проекты менеджера
 */
router.get('/manager/:managerId', async (req: Request, res: Response) => {
  try {
    const { managerId } = req.params as any;
    const projects = await projectService.getProjectsByManager(managerId);
    res.json(projects);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch projects' });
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
 * Удалить проект - требует EDIT права
 */
router.delete('/:id', requireProjectAccess, requireProjectEdit, async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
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
 * GET /api/projects/tree/all?companyIds=id1,id2,id3
 * Получить полное дерево проектов с опциональной фильтрацией по компаниям
 */
router.get('/tree/all', async (req: Request, res: Response) => {
  try {
    const { companyIds } = req.query;
    let companyIdArray: string[] | undefined;

    if (companyIds && typeof companyIds === 'string') {
      companyIdArray = companyIds.split(',').filter(id => id.trim());
    }

    const projects = await projectService.getProjectTree(companyIdArray);
    res.json(projects);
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
