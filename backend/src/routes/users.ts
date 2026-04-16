import { Router, Request, Response } from 'express';
import { userService } from '../services/userService';
import { authMiddleware } from '../middleware/authMiddleware';
import { AppDataSource } from '../config/database';
import { CompanyUser } from '../entities/CompanyUser';
import { ProjectMember } from '../entities/ProjectMember';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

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

// CREATE user (admin-created)
router.post('/', async (req: Request, res: Response) => {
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
    res.status(500).json({ error: error.message || 'Failed to create user' });
  }
});

// UPDATE user
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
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

// DELETE user
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params as any;
    const success = await userService.deleteUser(id);
    if (!success) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ message: 'User deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete user' });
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

// UPDATE user's company memberships (bulk replace)
router.put('/:id/companies', async (req: Request, res: Response) => {
  try {
    const userId = req.params.id as string;
    const { memberships } = req.body; // Array of { companyId, role }

    const companyUserRepo = AppDataSource.getRepository(CompanyUser);

    // Delete existing memberships
    await companyUserRepo.delete({ user_id: userId });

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
