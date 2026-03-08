"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userService = exports.UserService = void 0;
const database_1 = require("../config/database");
const User_1 = require("../entities/User");
class UserService {
    constructor() {
        this.userRepository = database_1.AppDataSource.getRepository(User_1.User);
    }
    async getAllUsers() {
        return this.userRepository.find({
            order: { created_at: 'DESC' },
        });
    }
    async searchUsers(query) {
        const searchQuery = `%${query}%`;
        return this.userRepository
            .createQueryBuilder('user')
            .where('LOWER(user.name) LIKE LOWER(:query)', { query: searchQuery })
            .orWhere('LOWER(user.account) LIKE LOWER(:query)', { query: searchQuery })
            .orWhere('LOWER(user.email) LIKE LOWER(:query)', { query: searchQuery })
            .orderBy('user.name', 'ASC')
            .limit(10)
            .getMany();
    }
    async getUserById(id) {
        return this.userRepository.findOne({ where: { id } });
    }
    async createUser(data) {
        const user = this.userRepository.create({
            name: data.name,
            email: data.email,
            account: data.account,
            password: '', // Admin-created users need to set password manually
        });
        return this.userRepository.save(user);
    }
    async updateUser(id, data) {
        const user = await this.getUserById(id);
        if (!user)
            return null;
        if (data.name)
            user.name = data.name;
        if (data.email)
            user.email = data.email;
        if (data.account)
            user.account = data.account;
        return this.userRepository.save(user);
    }
    async deleteUser(id) {
        const result = await this.userRepository.delete(id);
        return result.affected ? result.affected > 0 : false;
    }
}
exports.UserService = UserService;
exports.userService = new UserService();
//# sourceMappingURL=userService.js.map