import { Router, Request, Response } from 'express';
import { ProjectService } from '../services/projectService';
import { CreateProjectDTO, UpdateProjectDTO } from '../dtos/ProjectDTO';

const router = Router();
const projectService = new ProjectService();

/**
 * POST /api/projects
 * Создать новый проект
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, code, manager_id, description, parent_id } = req.body;

    if (!name || !manager_id) {
      res.status(400).json({
        error: 'Name and manager_id are required',
      });
      return;
    }

    const dto: CreateProjectDTO = {
      name,
      code: code || undefined,
      manager_id,
      description: description || null,
      parent_id: parent_id || null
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
 * Получить проект по ID
 */
router.get('/:id', async (req: Request, res: Response) => {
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
 * Обновить проект
 */
router.put('/:id', async (req: Request, res: Response) => {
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
 * Удалить проект
 */
router.delete('/:id', async (req: Request, res: Response) => {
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
 * GET /api/projects/tree
 * Получить полное дерево проектов
 */
router.get('/tree/all', async (req: Request, res: Response) => {
  try {
    const projects = await projectService.getProjectTree();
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
