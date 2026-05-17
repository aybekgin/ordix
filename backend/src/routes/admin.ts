// SPDX-License-Identifier: AGPL-3.0-only

import { Router, Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { UserService } from '../services/userService';
import { authMiddleware } from '../middleware/authMiddleware';
import { AppDataSource } from '../config/database';
import { CompanyUser, CompanyRole } from '../entities/CompanyUser';
import { hashPassword } from '../utils/passwordUtils';
import { User } from '../entities/User';

const router = Router();
const authService = new AuthService();
const userService = new UserService();

// All admin routes require authentication
router.use(authMiddleware);

/**
 * Middleware to check if user is OWNER of any company
 */
const requireCompanyOwner = async (req: Request, res: Response, next: Function) => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);
    const ownershipCount = await companyUserRepo.count({
      where: {
        user_id: req.userId,
        role: CompanyRole.OWNER,
      },
    });

    if (ownershipCount === 0) {
      res.status(403).json({ error: 'Only company owners can perform this action' });
      return;
    }

    next();
  } catch (error) {
    console.error('requireCompanyOwner middleware error:', error);
    res.status(500).json({ error: 'Failed to verify permissions' });
  }
};

/**
 * POST /api/admin/users/:userId/reset-password
 * Reset user password (OWNER only)
 * IMPORTANT: OWNER can only reset passwords of users in their companies
 */
router.delete('/users/:userId', requireCompanyOwner, async (req: Request, res: Response) => {
  try {
    const targetUserId = req.params.userId as string;
    if (req.userId === targetUserId) {
      res.status(400).json({ error: 'Use /api/users/me for self-deletion' });
      return;
    }
    const ok = await userService.softDeleteUser(targetUserId);
    if (!ok) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ message: 'User soft-deleted' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete user' });
  }
});

router.post('/users/:userId/reset-password', requireCompanyOwner, async (req: Request, res: Response) => {
  try {
    const targetUserId = req.params.userId as string;
    const currentUserId = req.userId!;
    const { newPassword } = req.body;

    if (!newPassword) {
      res.status(400).json({ error: 'newPassword is required' });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }

    // Get user
    const userRepo = AppDataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { id: targetUserId } });

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // SECURITY CHECK: Verify that target user is in at least one of the OWNER's companies
    const companyUserRepo = AppDataSource.getRepository(CompanyUser);

    // Get companies where current user is OWNER
    const ownerCompanies = await companyUserRepo.find({
      where: {
        user_id: currentUserId,
        role: CompanyRole.OWNER,
      },
      select: ['company_id'],
    });

    const ownerCompanyIds = ownerCompanies.map((cu) => cu.company_id);

    if (ownerCompanyIds.length === 0) {
      res.status(403).json({ error: 'You are not an owner of any company' });
      return;
    }

    // Check if target user is in any of the OWNER's companies
    const targetUserInCompanies = await companyUserRepo.count({
      where: {
        user_id: targetUserId,
        company_id: ownerCompanyIds.length === 1 ? ownerCompanyIds[0] : undefined,
      },
    });

    // If more than one company, use IN clause
    if (ownerCompanyIds.length > 1) {
      const query = companyUserRepo
        .createQueryBuilder('cu')
        .where('cu.user_id = :targetUserId', { targetUserId })
        .andWhere('cu.company_id IN (:...companyIds)', { companyIds: ownerCompanyIds });

      const count = await query.getCount();

      if (count === 0) {
        res.status(403).json({
          error: 'Access denied. You can only manage users in your companies.'
        });
        return;
      }
    } else if (targetUserInCompanies === 0) {
      res.status(403).json({
        error: 'Access denied. You can only manage users in your companies.'
      });
      return;
    }

    // All checks passed - reset password
    const hashedPassword = await hashPassword(newPassword);
    await userRepo.update(targetUserId, { password: hashedPassword });

    res.status(200).json({
      message: 'Password reset successfully',
    });
  } catch (error: any) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: error.message || 'Failed to reset password' });
  }
});

/**
 * GET /api/admin/users/:userId/can-manage
 * Check if current OWNER can manage a specific user
 */
router.get('/users/:userId/can-manage', requireCompanyOwner, async (req: Request, res: Response) => {
  try {
    const targetUserId = req.params.userId as string;
    const currentUserId = req.userId!;

    // Allow managing own profile
    if (targetUserId === currentUserId) {
      res.status(200).json({ canManage: true, reason: 'own_profile' });
      return;
    }

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);

    // Get companies where current user is OWNER
    const ownerCompanies = await companyUserRepo.find({
      where: {
        user_id: currentUserId,
        role: CompanyRole.OWNER,
      },
      select: ['company_id'],
    });

    const ownerCompanyIds = ownerCompanies.map((cu) => cu.company_id);

    if (ownerCompanyIds.length === 0) {
      res.status(200).json({ canManage: false, reason: 'not_owner' });
      return;
    }

    // Check if target user is in any of the OWNER's companies
    const query = companyUserRepo
      .createQueryBuilder('cu')
      .where('cu.user_id = :targetUserId', { targetUserId })
      .andWhere('cu.company_id IN (:...companyIds)', { companyIds: ownerCompanyIds });

    const count = await query.getCount();

    if (count === 0) {
      res.status(200).json({ canManage: false, reason: 'not_in_company' });
      return;
    }

    res.status(200).json({ canManage: true, reason: 'in_company' });
  } catch (error: any) {
    console.error('Can manage check error:', error);
    res.status(500).json({ error: error.message || 'Failed to check permissions' });
  }
});

export default router;
