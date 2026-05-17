// SPDX-License-Identifier: AGPL-3.0-only

/// <reference path="../types/express.d.ts" />
import { Router, Request, Response } from 'express';
import { AuthService } from '../services/authService';
import { RegisterDTO, LoginDTO } from '../dtos/AuthDTO';
import { authMiddleware } from '../middleware/authMiddleware';
import { authRateLimiter } from '../middleware/rateLimit';

const router = Router();
const authService = new AuthService();

/**
 * POST /api/auth/register
 * Регистрация нового пользователя
 * Note: Registration doesn't return tokens - user must login after
 */
router.post('/register', authRateLimiter, async (req: Request, res: Response) => {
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

    res.status(201).json({
      message: 'User registered successfully. Please login to get access tokens.',
      user,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Логин пользователя - возвращает JWT токены
 */
router.post('/login', authRateLimiter, async (req: Request, res: Response) => {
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

    const result = await authService.login(loginDTO);

    res.status(200).json({
      message: 'Login successful',
      user: result.user,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
    });
  } catch (error: any) {
    res.status(401).json({ error: error.message || 'Login failed' });
  }
});

/**
 * POST /api/auth/refresh
 * Обновить access token используя refresh token
 */
router.post('/refresh', authRateLimiter, async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({
        error: 'Refresh token is required',
      });
      return;
    }

    const tokens = await authService.refreshAccessToken(refreshToken);

    res.status(200).json({
      message: 'Token refreshed successfully',
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    });
  } catch (error: any) {
    res.status(401).json({ error: error.message || 'Token refresh failed' });
  }
});

/**
 * POST /api/auth/logout
 * Выйти из системы - отозвать refresh token
 */
router.post('/logout', async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      res.status(400).json({
        error: 'Refresh token is required',
      });
      return;
    }

    await authService.logout(refreshToken);

    res.status(200).json({
      message: 'Logout successful',
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Logout failed' });
  }
});

/**
 * POST /api/auth/change-password
 * Изменить пароль - требует аутентификации
 */
router.post('/change-password', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { oldPassword, newPassword } = req.body;

    // Валидация
    if (!oldPassword || !newPassword) {
      res.status(400).json({
        error: 'oldPassword and newPassword are required',
      });
      return;
    }

    // userId берется из JWT токена через authMiddleware
    if (!req.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    await authService.updatePassword(req.userId, oldPassword, newPassword);
    res.status(200).json({
      message: 'Password changed successfully',
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to change password' });
  }
});

/**
 * GET /api/auth/me
 * Получить информацию о текущем пользователе
 */
router.get('/me', authMiddleware, async (req: Request, res: Response) => {
  try {
    if (!req.userId) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const user = await authService.getUserById(req.userId);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.status(200).json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to get user info' });
  }
});

export default router;
