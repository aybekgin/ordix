import { AppDataSource } from '../config/database';
import { User } from '../entities/User';

interface CreateUserAdminDTO {
  name: string;
  email: string;
  account: string;
}

interface UpdateUserAdminDTO {
  name?: string;
  email?: string;
  account?: string;
}

export class UserService {
  private userRepository = AppDataSource.getRepository(User);

  async getAllUsers(): Promise<User[]> {
    return this.userRepository.find({
      order: { created_at: 'DESC' },
    });
  }

  async searchUsers(query: string): Promise<User[]> {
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

  async getUserById(id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async createUser(data: CreateUserAdminDTO): Promise<User> {
    const user = this.userRepository.create({
      name: data.name,
      email: data.email,
      account: data.account,
      password: '', // Admin-created users need to set password manually
    });
    return this.userRepository.save(user);
  }

  async updateUser(id: string, data: UpdateUserAdminDTO): Promise<User | null> {
    const user = await this.getUserById(id);
    if (!user) return null;

    if (data.name) user.name = data.name;
    if (data.email) user.email = data.email;
    if (data.account) user.account = data.account;

    return this.userRepository.save(user);
  }

  async deleteUser(id: string): Promise<boolean> {
    const result = await this.userRepository.delete(id);
    return result.affected ? result.affected > 0 : false;
  }
}

export const userService = new UserService();
