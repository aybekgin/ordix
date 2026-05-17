// SPDX-License-Identifier: AGPL-3.0-only

import { Router, Request, Response } from 'express';
import { userService } from '../services/userService';
import { authMiddleware } from '../middleware/authMiddleware';
import { AppDataSource } from '../config/database';
import { CompanyUser, CompanyRole } from '../entities/CompanyUser';
import { ProjectMember } from '../entities/ProjectMember';
import { KeycloakConflictError } from '../utils/keycloakAdminClient';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

/**
 * Middleware to check if user is OWNER of any company
 * Used for admin operations on users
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

// GET all users
router.get('/', async (req: Request, res: Response) => {
  try {
    const { search } = req.query;
    if (search) {
      const users = await userService.searchUsers(search as string);
      res.json(users);
    } else {
      const users = await userService.getAllUsers();
      res.json(users);
    }
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch users' });
  }
});

// GET user by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const user = await userService.getUserById(id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch user' });
  }
});

// CREATE user (admin-created) - OWNER only
router.post('/', requireCompanyOwner, async (req: Request, res: Response) => {
  try {
    const { name, email, account } = req.body;
    if (!name || !email || !account) {
      res.status(400).json({ error: 'Name, email and account are required' });
      return;
    }
    const user = await userService.createUser({ name, email, account });
    res.status(201).json({
      message: 'User created successfully',
      user,
    });
  } catch (error: any) {
    if (error instanceof KeycloakConflictError) {
      res.status(409).json({ error: 'User with this username or email already exists in Keycloak' });
      return;
    }
    console.error('Failed to create user:', error);
    res.status(500).json({ error: error.message || 'Failed to create user' });
  }
});

// UPDATE user - users can only update themselves, or OWNER can update users in their companies
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const currentUserId = req.userId;

    // Allow users to update their own profile
    if (id !== currentUserId) {
      // If updating another user, must be OWNER
      const companyUserRepo = AppDataSource.getRepository(CompanyUser);
      const isOwner = await companyUserRepo.count({
        where: {
          user_id: currentUserId,
          role: CompanyRole.OWNER,
        },
      });

      if (isOwner === 0) {
        res.status(403).json({ error: 'Access denied. You can only update your own profile.' });
        return;
      }

      // Verify target user is in one of OWNER's companies
      const ownerCompanies = await companyUserRepo.find({
        where: {
          user_id: currentUserId,
          role: CompanyRole.OWNER,
        },
        select: ['company_id'],
      });

      const ownerCompanyIds = ownerCompanies.map((cu) => cu.company_id);

      const targetUserInCompanies = await companyUserRepo
        .createQueryBuilder('cu')
        .where('cu.user_id = :targetUserId', { targetUserId: id })
        .andWhere('cu.company_id IN (:...companyIds)', { companyIds: ownerCompanyIds })
        .getCount();

      if (targetUserInCompanies === 0) {
        res.status(403).json({
          error: 'Access denied. You can only manage users in your companies.'
        });
        return;
      }
    }

    const user = await userService.updateUser(id, req.body);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({
      message: 'User updated successfully',
      user,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update user' });
  }
});

// SOFT DELETE - only for self-deletion
// Users can only delete their own account
router.delete('/me', async (req: Request, res: Response) => {
  try {
    // Get current user ID from auth middleware
    const currentUserId = req.userId || req.ordixUser?.id;

    if (!currentUserId) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    const success = await userService.softDeleteUser(currentUserId);
    if (!success) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      message: 'Your account has been deactivated. You can contact support to restore it within 30 days.'
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete account' });
  }
});

// GET user's company memberships
router.get('/:id/companies', async (req: Request, res: Response) => {
  try {
    const userId = req.params.id as string;
    const companyUserRepo = AppDataSource.getRepository(CompanyUser);
    const memberships = await companyUserRepo.find({
      where: { user_id: userId },
      relations: ['company'],
    });
    res.json(memberships);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch company memberships' });
  }
});

// UPDATE user's company memberships (bulk replace) - OWNER only
// DEPRECATED: Use /api/companies/:companyId/members endpoints instead
router.put('/:id/companies', requireCompanyOwner, async (req: Request, res: Response) => {
  try {
    const userId = req.params.id as string;
    const currentUserId = req.userId!;
    const { memberships } = req.body; // Array of { companyId, role }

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

    // Validate that all memberships are for companies where current user is OWNER
    if (memberships && memberships.length > 0) {
      for (const m of memberships) {
        if (!ownerCompanyIds.includes(m.companyId)) {
          res.status(403).json({
            error: `Access denied. You can only manage memberships for your own companies.`
          });
          return;
        }

        // Only OWNER can assign OWNER role
        if (m.role === CompanyRole.OWNER && userId !== currentUserId) {
          res.status(403).json({
            error: 'Access denied. Only company OWNER can assign OWNER role.'
          });
          return;
        }
      }
    }

    // Get existing memberships for this user
    const existingMemberships = await companyUserRepo.find({
      where: { user_id: userId },
    });

    // Only delete memberships for companies where current user is OWNER
    for (const existing of existingMemberships) {
      if (ownerCompanyIds.includes(existing.company_id)) {
        await companyUserRepo.remove(existing);
      }
    }

    // Create new memberships
    if (memberships && memberships.length > 0) {
      const newMemberships = memberships.map((m: any) =>
        companyUserRepo.create({
          user_id: userId,
          company_id: m.companyId,
          role: m.role,
        })
      );
      await companyUserRepo.save(newMemberships);
    }

    res.json({ message: 'Company memberships updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update company memberships' });
  }
});

// GET user's project memberships
router.get('/:id/projects', async (req: Request, res: Response) => {
  try {
    const userId = req.params.id as string;
    const projectMemberRepo = AppDataSource.getRepository(ProjectMember);
    const memberships = await projectMemberRepo.find({
      where: { user_id: userId },
      relations: ['project'],
    });
    res.json(memberships);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch project memberships' });
  }
});

// UPDATE user's project memberships (bulk replace)
router.put('/:id/projects', async (req: Request, res: Response) => {
  try {
    const userId = req.params.id as string;
    const { memberships } = req.body; // Array of { projectId, permission }

    const projectMemberRepo = AppDataSource.getRepository(ProjectMember);

    // Delete existing memberships
    await projectMemberRepo.delete({ user_id: userId });

    // Create new memberships
    if (memberships && memberships.length > 0) {
      const newMemberships = memberships.map((m: any) =>
        projectMemberRepo.create({
          user_id: userId,
          project_id: m.projectId,
          permission: m.permission,
        })
      );
      await projectMemberRepo.save(newMemberships);
    }

    res.json({ message: 'Project memberships updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update project memberships' });
  }
});

export default router;
