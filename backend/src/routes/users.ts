import { Router, Request, Response } from 'express';
import { userService } from '../services/userService';

const router = Router();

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

export default router;
