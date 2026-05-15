import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { CompanyUser } from '../entities/CompanyUser';
import { createKeycloakUser, disableKeycloakUser } from '../utils/keycloakAdminClient';

const DEFAULT_TEMP_PASSWORD = process.env.KEYCLOAK_TEMP_PASSWORD || 'ChangeMe2024!';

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
    // 1. Insert into Postgres first (so we have an Ordix user id to return on Keycloak failure logs).
    const user = this.userRepository.create({
      name: data.name,
      email: data.email,
      account: data.account,
      password: '', // Auth lives in Keycloak; this column is legacy.
      primary_company_id: data.primary_company_id || null,
    });
    const savedUser = await this.userRepository.save(user);

    // 2. Provision matching Keycloak user with shared temporary password.
    //    Keycloak forces password change on first login via the UPDATE_PASSWORD required action.
    try {
      const [firstName, ...rest] = data.name.trim().split(/\s+/);
      const lastName = rest.join(' ');

      const keycloakId = await createKeycloakUser({
        username: data.account,
        email: data.email,
        firstName: firstName || data.name,
        lastName,
        temporaryPassword: DEFAULT_TEMP_PASSWORD,
      });

      savedUser.keycloak_id = keycloakId;
      return await this.userRepository.save(savedUser);
    } catch (err) {
      // Roll back Postgres insert — we don't want orphan Ordix users without a Keycloak counterpart.
      await this.userRepository.delete(savedUser.id);
      throw err;
    }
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

    // Disable Keycloak account so the soft-deleted user can no longer obtain a token.
    if (user.keycloak_id) {
      try {
        await disableKeycloakUser(user.keycloak_id);
      } catch (err) {
        // Don't fail the soft-delete — Postgres state is the source of truth, log and continue.
        console.error(`Failed to disable Keycloak user ${user.keycloak_id}:`, err);
      }
    }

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
