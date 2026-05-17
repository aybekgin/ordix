// SPDX-License-Identifier: AGPL-3.0-only

import { Router, Request, Response } from 'express';
import { ProjectColumnService } from '../services/projectColumnService';
import { CreateProjectColumnDTO, UpdateProjectColumnDTO } from '../dtos/ProjectColumnDTO';

const router = Router();
const projectColumnService = new ProjectColumnService();

/**
 * GET /api/projects/:projectId/columns
 * Получить все столбцы проекта
 */
router.get('/:projectId/columns', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params as any;

    const columns = await projectColumnService.getColumnsByProject(projectId);
    res.json(columns);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch columns' });
  }
});

/**
 * POST /api/projects/:projectId/columns
 * Создать новый столбец
 */
router.post('/:projectId/columns', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params as any;
    const { date } = req.body;

    if (!date) {
      res.status(400).json({ error: 'date is required' });
      return;
    }

    const dto: CreateProjectColumnDTO = {
      project_id: projectId,
      column_date: date,
    };

    const column = await projectColumnService.createColumn(dto);

    res.status(201).json({
      message: 'Column created successfully',
      column,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to create column' });
  }
});

/**
 * PATCH /api/projects/:projectId/columns/:columnId
 * Обновить столбец
 */
router.patch('/:projectId/columns/:columnId', async (req: Request, res: Response) => {
  try {
    const { columnId } = req.params as any;
    const dto: UpdateProjectColumnDTO = req.body;

    const column = await projectColumnService.updateColumn(columnId, dto);

    if (!column) {
      res.status(404).json({ error: 'Column not found' });
      return;
    }

    res.json({
      message: 'Column updated successfully',
      column,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update column' });
  }
});

/**
 * DELETE /api/projects/:projectId/columns/:columnId
 * Удалить столбец (мягкое удаление)
 */
router.delete('/:projectId/columns/:columnId', async (req: Request, res: Response) => {
  try {
    const { columnId } = req.params as any;

    const success = await projectColumnService.deleteColumn(columnId);

    if (!success) {
      res.status(404).json({ error: 'Column not found' });
      return;
    }

    res.json({ message: 'Column deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete column' });
  }
});

export default router;
