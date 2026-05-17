// SPDX-License-Identifier: AGPL-3.0-only

import { Router, Request, Response } from 'express';
import { ReportService } from '../services/reportService';
import { requireProjectAccess } from '../middleware/projectMiddleware';
import { authMiddleware } from '../middleware/authMiddleware';

const router = Router();
const reportService = new ReportService();

router.use(authMiddleware);

function parseDate(v: any): Date | null {
  if (typeof v !== 'string') return null;
  const m = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(`${v}T00:00:00.000Z`);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * GET /api/reports/projects/:projectId/daily?date=YYYY-MM-DD
 */
router.get(
  '/projects/:projectId/daily',
  requireProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const projectId = req.params.projectId as string;
      const dateParam = req.query.date as string | undefined;
      const date = dateParam ? parseDate(dateParam) : new Date();
      if (!date) {
        res.status(400).json({ error: 'Invalid date. Expected YYYY-MM-DD.' });
        return;
      }
      const report = await reportService.daily(projectId, date);
      res.json(report);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to build daily report' });
    }
  }
);

/**
 * GET /api/reports/projects/:projectId/sprint
 */
router.get(
  '/projects/:projectId/sprint',
  requireProjectAccess,
  async (req: Request, res: Response) => {
    try {
      const projectId = req.params.projectId as string;
      const report = await reportService.sprint(projectId);
      res.json(report);
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to build sprint report' });
    }
  }
);

export default router;
