"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authService_1 = require("../services/authService");
const uuid_1 = require("uuid");
const router = (0, express_1.Router)();
const authService = new authService_1.AuthService();
// Простая функция для генерации token
function generateToken() {
    return (0, uuid_1.v4)();
}
/**
 * POST /api/auth/register
 * Регистрация нового пользователя
 */
router.post('/register', async (req, res) => {
    try {
        const { name, email, account, password } = req.body;
        // Валидация
        if (!name || !email || !account || !password) {
            res.status(400).json({
                error: 'Name, email, account and password are required',
            });
            return;
        }
        const registerDTO = {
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
    }
    catch (error) {
        res.status(400).json({ error: error.message || 'Registration failed' });
    }
});
/**
 * POST /api/auth/login
 * Логин пользователя
 */
router.post('/login', async (req, res) => {
    try {
        const { account, password } = req.body;
        // Валидация
        if (!account || !password) {
            res.status(400).json({
                error: 'Account and password are required',
            });
            return;
        }
        const loginDTO = {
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
    }
    catch (error) {
        res.status(401).json({ error: error.message || 'Login failed' });
    }
});
/**
 * POST /api/auth/change-password
 * Изменить пароль
 */
router.post('/change-password', async (req, res) => {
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
    }
    catch (error) {
        res.status(400).json({ error: error.message || 'Failed to change password' });
    }
});
exports.default = router;
//# sourceMappingURL=auth.js.map