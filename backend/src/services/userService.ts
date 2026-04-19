import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { CompanyUser } from '../entities/CompanyUser';

interface CreateUserAdminDTO {
  name: string;
  email: string;
  account: string;
  primary_company_id?: string;
}

interface UpdateUserAdminDTO {
  name?: string;
  email?: string;
  account?: string;
  primary_company_id?: string;
}

export class UserService {
  private userRepository = AppDataSource.getRepository(User);
  private companyUserRepository = AppDataSource.getRepository(CompanyUser);

  async getAllUsers(): Promise<any[]> {
    const users = await this.userRepository.find({
      where: { deleted_at: null }, // Only non-deleted users
      relations: ['primaryCompany'],
      order: { created_at: 'DESC' },
    });

    // Get primary company role for each user
    const usersWithRole = await Promise.all(
      users.map(async (user) => {
        let primaryCompanyRole = null;
        if (user.primary_company_id) {
          const companyUser = await this.companyUserRepository.findOne({
            where: {
              user_id: user.id,
              company_id: user.primary_company_id,
            },
          });
          primaryCompanyRole = companyUser?.role || null;
        }

        return {
          ...user,
          primary_company_role: primaryCompanyRole,
        };
      })
    );

    return usersWithRole;
  }

  async searchUsers(query: string): Promise<User[]> {
    const searchQuery = `%${query}%`;
    return this.userRepository
      .createQueryBuilder('user')
      .where('user.deleted_at IS NULL') // Only non-deleted users
      .andWhere(
        '(LOWER(user.name) LIKE LOWER(:query) OR LOWER(user.account) LIKE LOWER(:query) OR LOWER(user.email) LIKE LOWER(:query))',
        { query: searchQuery }
      )
      .orderBy('user.name', 'ASC')
      .limit(10)
      .getMany();
  }

  async getUserById(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id, deleted_at: null } // Only non-deleted users
    });
  }

  async createUser(data: CreateUserAdminDTO): Promise<User> {
    const user = this.userRepository.create({
      name: data.name,
      email: data.email,
      account: data.account,
      password: '', // Admin-created users need to set password manually
      primary_company_id: data.primary_company_id || null,
    });
    return this.userRepository.save(user);
  }

  async updateUser(id: string, data: UpdateUserAdminDTO): Promise<User | null> {
    const user = await this.getUserById(id);
    if (!user) return null;

    if (data.name) user.name = data.name;
    if (data.email) user.email = data.email;
    if (data.account) user.account = data.account;
    if (data.primary_company_id !== undefined) {
      user.primary_company_id = data.primary_company_id || null;
    }

    return this.userRepository.save(user);
  }

  /**
   * Soft delete user - sets deleted_at timestamp
   * This is a logical deletion, user data remains in database
   * Can be restored within 30 days by support
   */
  async softDeleteUser(id: string): Promise<boolean> {
    const user = await this.getUserById(id);
    if (!user) return false;

    user.deleted_at = new Date();
    await this.userRepository.save(user);
    return true;
  }

  /**
   * Hard delete - permanently removes user from database
   * ONLY FOR ADMIN USE OR AUTOMATED CLEANUP
   * Should not be exposed via API
   */
  async deleteUser(id: string): Promise<boolean> {
    const result = await this.userRepository.delete(id);
    return result.affected ? result.affected > 0 : false;
  }
}

export const userService = new UserService();
