import { Router, Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { RegisterDTO, LoginDTO, AuthResponseDTO } from '../dtos/AuthDTO';
import { v4 as uuidv4 } from 'uuid';

const router = Router();
const authService = new AuthService();

// Простая функция для генерации token
function generateToken(): string {
  return uuidv4();
}

/**
 * POST /api/auth/register
 * Регистрация нового пользователя
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, account, password } = req.body;

    // Валидация
    if (!name || !email || !account || !password) {
      res.status(400).json({
        error: 'Name, email, account and password are required',
      });
      return;
    }

    const registerDTO: RegisterDTO = {
      name,
      email,
      account,
      password,
    };

    const user = await authService.register(registerDTO);
    const token = generateToken();

    res.status(201).json({
      message: 'User registered successfully',
      user,
      token,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Логин пользователя
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { account, password } = req.body;

    // Валидация
    if (!account || !password) {
      res.status(400).json({
        error: 'Account and password are required',
      });
      return;
    }

    const loginDTO: LoginDTO = {
      account,
      password,
    };

    const user = await authService.login(loginDTO);
    const token = generateToken();

    res.status(200).json({
      message: 'Login successful',
      user,
      token,
    });
  } catch (error: any) {
    res.status(401).json({ error: error.message || 'Login failed' });
  }
});

/**
 * POST /api/auth/change-password
 * Изменить пароль
 */
router.post('/change-password', async (req: Request, res: Response) => {
  try {
    const { userId, oldPassword, newPassword } = req.body;

    // Валидация
    if (!userId || !oldPassword || !newPassword) {
      res.status(400).json({
        error: 'UserId, oldPassword and newPassword are required',
      });
      return;
    }

    await authService.updatePassword(userId, oldPassword, newPassword);
    res.status(200).json({
      message: 'Password changed successfully',
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to change password' });
  }
});

export default router;
