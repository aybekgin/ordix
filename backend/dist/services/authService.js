"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const database_1 = require("../config/database");
const User_1 = require("../entities/User");
const passwordUtils_1 = require("../utils/passwordUtils");
const AuthDTO_1 = require("../dtos/AuthDTO");
class AuthService {
    constructor() {
        this.userRepository = database_1.AppDataSource.getRepository(User_1.User);
    }
    /**
     * Регистрация нового пользователя
     */
    async register(registerDTO) {
        // Проверяем что пользователь с таким email не существует
        const existingEmailUser = await this.userRepository.findOne({
            where: { email: registerDTO.email },
        });
        if (existingEmailUser) {
            throw new Error('User with this email already exists');
        }
        // Проверяем что пользователь с таким account не существует
        const existingAccountUser = await this.userRepository.findOne({
            where: { account: registerDTO.account },
        });
        if (existingAccountUser) {
            throw new Error('User with this account already exists');
        }
        // Хэшируем пароль
        const hashedPassword = await (0, passwordUtils_1.hashPassword)(registerDTO.password);
        // Создаем пользователя
        const user = this.userRepository.create({
            name: registerDTO.name,
            email: registerDTO.email,
            account: registerDTO.account,
            password: hashedPassword,
        });
        const savedUser = await this.userRepository.save(user);
        return new AuthDTO_1.UserResponseDTO(savedUser);
    }
    /**
     * Логин пользователя
     */
    async login(loginDTO) {
        // Ищем пользователя по account
        const user = await this.userRepository.findOne({
            where: { account: loginDTO.account },
        });
        if (!user) {
            throw new Error('Invalid account or password');
        }
        // Проверяем пароль
        const isPasswordValid = await (0, passwordUtils_1.comparePassword)(loginDTO.password, user.password);
        if (!isPasswordValid) {
            throw new Error('Invalid account or password');
        }
        return new AuthDTO_1.UserResponseDTO(user);
    }
    /**
     * Получить пользователя по ID
     */
    async getUserById(userId) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!user) {
            return null;
        }
        return new AuthDTO_1.UserResponseDTO(user);
    }
    /**
     * Обновить пароль
     */
    async updatePassword(userId, oldPassword, newPassword) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!user) {
            throw new Error('User not found');
        }
        // Проверяем старый пароль
        const isPasswordValid = await (0, passwordUtils_1.comparePassword)(oldPassword, user.password);
        if (!isPasswordValid) {
            throw new Error('Invalid old password');
        }
        // Хэшируем новый пароль
        const hashedPassword = await (0, passwordUtils_1.hashPassword)(newPassword);
        // Обновляем пароль
        await this.userRepository.update(userId, {
            password: hashedPassword,
        });
    }
}
exports.AuthService = AuthService;
//# sourceMappingURL=authService.js.map