// SPDX-License-Identifier: AGPL-3.0-only

import { IsNull } from 'typeorm';
import { AppDataSource } from '../config/database';
import { User } from '../entities/User';
import { createKeycloakUser, disableKeycloakUser } from '../utils/keycloakAdminClient';

const DEFAULT_TEMP_PASSWORD = process.env.KEYCLOAK_TEMP_PASSWORD || 'ChangeMe2024!';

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
      where: { deleted_at: IsNull() },
      order: { created_at: 'DESC' },
    });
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
      where: { id, deleted_at: IsNull() } // Only non-deleted users
    });
  }

  async createUser(data: CreateUserAdminDTO): Promise<User> {
    // 1. Insert into Postgres first (so we have an Ordix user id to return on Keycloak failure logs).
    const user = this.userRepository.create({
      name: data.name,
      email: data.email,
      account: data.account,
      password: '', // Auth lives in Keycloak; this column is legacy.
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
