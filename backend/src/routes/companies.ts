// SPDX-License-Identifier: AGPL-3.0-only

/// <reference path="../types/express.d.ts" />
import { Router, Request, Response } from 'express';
import { CompanyService } from '../services/companyService';
import { authMiddleware } from '../middleware/authMiddleware';
import {
  requireCompanyAccess,
  requireCompanyAdmin,
  requireCompanyOwner,
} from '../middleware/companyMiddleware';
import { CompanyRole } from '../entities/CompanyUser';

const router = Router();
const companyService = new CompanyService();

// All routes require authentication
router.use(authMiddleware);

/**
 * POST /api/companies
 * Create a new company
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, slug } = req.body;

    if (!name || !slug) {
      res.status(400).json({ error: 'Name and slug are required' });
      return;
    }

    if (!req.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const company = await companyService.createCompany(name, slug, req.userId);

    res.status(201).json({
      message: 'Company created successfully',
      company,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to create company' });
  }
});

/**
 * GET /api/companies
 * Get all companies for the authenticated user
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const companies = await companyService.getUserCompanies(req.userId);

    res.status(200).json(companies);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch companies' });
  }
});

/**
 * GET /api/companies/:companyId
 * Get company details
 */
router.get('/:companyId', requireCompanyAccess, async (req: Request, res: Response) => {
  try {
    const { companyId } = req.params;

    const company = await companyService.getCompanyById(companyId as string);

    if (!company) {
      res.status(404).json({ error: 'Company not found' });
      return;
    }

    res.status(200).json(company);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch company' });
  }
});

/**
 * PUT /api/companies/:companyId
 * Update company info (requires OWNER or ADMIN role)
 */
router.put('/:companyId', requireCompanyAccess, requireCompanyAdmin, async (req: Request, res: Response) => {
  try {
    const { companyId } = req.params;
    const { name, slug } = req.body;

    const updates: { name?: string; slug?: string } = {};
    if (name) updates.name = name;
    if (slug) updates.slug = slug;

    const company = await companyService.updateCompany(companyId as string, updates);

    res.status(200).json({
      message: 'Company updated successfully',
      company,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to update company' });
  }
});

/**
 * DELETE /api/companies/:companyId
 * Soft delete company (requires OWNER role)
 */
router.delete('/:companyId', requireCompanyAccess, requireCompanyOwner, async (req: Request, res: Response) => {
  try {
    const { companyId } = req.params;

    await companyService.deleteCompany(companyId as string);

    res.status(200).json({
      message: 'Company deleted successfully',
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to delete company' });
  }
});

/**
 * GET /api/companies/:companyId/members
 * Get all members of a company
 */
router.get('/:companyId/members', requireCompanyAccess, async (req: Request, res: Response) => {
  try {
    const { companyId } = req.params;

    const members = await companyService.getCompanyMembers(companyId as string);

    res.status(200).json(members);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch company members' });
  }
});

/**
 * POST /api/companies/:companyId/members
 * Add a user to company (requires OWNER or ADMIN role)
 */
router.post('/:companyId/members', requireCompanyAccess, requireCompanyAdmin, async (req: Request, res: Response) => {
  try {
    const { companyId } = req.params;
    const { userId, role } = req.body;
    const currentUserRole = (req as any).companyRole as CompanyRole;

    if (!userId) {
      res.status(400).json({ error: 'userId is required' });
      return;
    }

    // Validate role if provided
    const memberRole = role || CompanyRole.MEMBER;
    if (!Object.values(CompanyRole).includes(memberRole)) {
      res.status(400).json({ error: 'Invalid role' });
      return;
    }

    // Only OWNER can assign OWNER role
    if (memberRole === CompanyRole.OWNER && currentUserRole !== CompanyRole.OWNER) {
      res.status(403).json({
        error: 'Access denied. Only company OWNER can assign OWNER role.'
      });
      return;
    }

    const companyUser = await companyService.addCompanyMember(companyId as string, userId, memberRole);

    res.status(201).json({
      message: 'User added to company successfully',
      companyUser,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to add user to company' });
  }
});

/**
 * PUT /api/companies/:companyId/members/:userId
 * Update user's role in company (requires OWNER or ADMIN role)
 */
router.put(
  '/:companyId/members/:userId',
  requireCompanyAccess,
  requireCompanyAdmin,
  async (req: Request, res: Response) => {
    try {
      const { companyId, userId } = req.params;
      const { role } = req.body;
      const currentUserRole = (req as any).companyRole as CompanyRole;

      if (!role) {
        res.status(400).json({ error: 'role is required' });
        return;
      }

      if (!Object.values(CompanyRole).includes(role)) {
        res.status(400).json({ error: 'Invalid role' });
        return;
      }

      // Only OWNER can assign OWNER role
      if (role === CompanyRole.OWNER && currentUserRole !== CompanyRole.OWNER) {
        res.status(403).json({
          error: 'Access denied. Only company OWNER can assign OWNER role.'
        });
        return;
      }

      const companyUser = await companyService.updateMemberRole(
        companyId as string,
        userId as string,
        role
      );

      res.status(200).json({
        message: 'User role updated successfully',
        companyUser,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to update user role' });
    }
  }
);

/**
 * DELETE /api/companies/:companyId/members/:userId
 * Remove user from company (requires OWNER or ADMIN role)
 */
router.delete(
  '/:companyId/members/:userId',
  requireCompanyAccess,
  requireCompanyAdmin,
  async (req: Request, res: Response) => {
    try {
      const { companyId, userId } = req.params;

      await companyService.removeMember(companyId as string, userId as string);

      res.status(200).json({
        message: 'User removed from company successfully',
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed to remove user from company' });
    }
  }
);

export default router;
