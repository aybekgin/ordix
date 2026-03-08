"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userService_1 = require("../services/userService");
const router = (0, express_1.Router)();
// GET all users
router.get('/', async (req, res) => {
    try {
        const { search } = req.query;
        if (search) {
            const users = await userService_1.userService.searchUsers(search);
            res.json(users);
        }
        else {
            const users = await userService_1.userService.getAllUsers();
            res.json(users);
        }
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch users' });
    }
});
// GET user by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const user = await userService_1.userService.getUserById(id);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json(user);
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch user' });
    }
});
// CREATE user (admin-created)
router.post('/', async (req, res) => {
    try {
        const { name, email, account } = req.body;
        if (!name || !email || !account) {
            res.status(400).json({ error: 'Name, email and account are required' });
            return;
        }
        const user = await userService_1.userService.createUser({ name, email, account });
        res.status(201).json({
            message: 'User created successfully',
            user,
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to create user' });
    }
});
// UPDATE user
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const user = await userService_1.userService.updateUser(id, req.body);
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json({
            message: 'User updated successfully',
            user,
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to update user' });
    }
});
// DELETE user
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const success = await userService_1.userService.deleteUser(id);
        if (!success) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json({ message: 'User deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: error.message || 'Failed to delete user' });
    }
});
exports.default = router;
//# sourceMappingURL=users.js.map