// SPDX-License-Identifier: AGPL-3.0-only

import { AppDataSource } from '../config/database';
import { Company } from '../entities/Company';
import { CompanyUser, CompanyRole } from '../entities/CompanyUser';
import { User } from '../entities/User';

export class CompanyService {
  private companyRepository = AppDataSource.getRepository(Company);
  private companyUserRepository = AppDataSource.getRepository(CompanyUser);
  private userRepository = AppDataSource.getRepository(User);

  /**
   * Create a new company
   */
  async createCompany(name: string, slug: string, createdBy: string): Promise<Company> {
    // Check if slug is already taken
    const existingCompany = await this.companyRepository.findOne({
      where: { slug },
    });

    if (existingCompany) {
      throw new Error('Company with this slug already exists');
    }

    // Create company
    const company = this.companyRepository.create({
      name,
      slug,
      created_by: createdBy,
    });

    const savedCompany = await this.companyRepository.save(company);

    // Add creator as OWNER
    const companyUser = this.companyUserRepository.create({
      company_id: savedCompany.id,
      user_id: createdBy,
      role: CompanyRole.OWNER,
    });

    await this.companyUserRepository.save(companyUser);

    return savedCompany;
  }

  /**
   * Get company by ID
   */
  async getCompanyById(companyId: string): Promise<Company | null> {
    return await this.companyRepository.findOne({
      where: { id: companyId },
      relations: ['creator'],
    });
  }

  /**
   * Get all companies for a user
   */
  async getUserCompanies(userId: string): Promise<{ company: Company; role: CompanyRole }[]> {
    const companyUsers = await this.companyUserRepository.find({
      where: { user_id: userId },
      relations: ['company', 'company.creator'],
    });

    return companyUsers.map((cu) => ({
      company: cu.company,
      role: cu.role,
    }));
  }

  /**
   * Update company info (name, slug)
   * Only OWNER/ADMIN can update
   */
  async updateCompany(companyId: string, updates: { name?: string; slug?: string }): Promise<Company> {
    const company = await this.companyRepository.findOne({
      where: { id: companyId },
    });

    if (!company) {
      throw new Error('Company not found');
    }

    // If slug is changing, check uniqueness
    if (updates.slug && updates.slug !== company.slug) {
      const existingCompany = await this.companyRepository.findOne({
        where: { slug: updates.slug },
      });

      if (existingCompany) {
        throw new Error('Company with this slug already exists');
      }
    }

    Object.assign(company, updates);
    return await this.companyRepository.save(company);
  }

  /**
   * Soft delete company (only OWNER can delete)
   */
  async deleteCompany(companyId: string): Promise<void> {
    const company = await this.companyRepository.findOne({
      where: { id: companyId },
    });

    if (!company) {
      throw new Error('Company not found');
    }

    await this.companyRepository.softRemove(company);
  }

  /**
   * Get all members of a company
   */
  async getCompanyMembers(companyId: string): Promise<{ user: User; role: CompanyRole; joinedAt: Date }[]> {
    const companyUsers = await this.companyUserRepository.find({
      where: { company_id: companyId },
      relations: ['user'],
      order: { created_at: 'ASC' },
    });

    return companyUsers.map((cu) => ({
      user: cu.user,
      role: cu.role,
      joinedAt: cu.created_at,
    }));
  }

  /**
   * Add a user to company with specific role
   */
  async addCompanyMember(
    companyId: string,
    userId: string,
    role: CompanyRole = CompanyRole.MEMBER
  ): Promise<CompanyUser> {
    // Check if user exists
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Check if company exists
    const company = await this.companyRepository.findOne({
      where: { id: companyId },
    });

    if (!company) {
      throw new Error('Company not found');
    }

    // Check if user is already a member
    const existingMembership = await this.companyUserRepository.findOne({
      where: {
        company_id: companyId,
        user_id: userId,
      },
    });

    if (existingMembership) {
      throw new Error('User is already a member of this company');
    }

    // Create membership
    const companyUser = this.companyUserRepository.create({
      company_id: companyId,
      user_id: userId,
      role,
    });

    return await this.companyUserRepository.save(companyUser);
  }

  /**
   * Update user's role in company
   */
  async updateMemberRole(companyId: string, userId: string, newRole: CompanyRole): Promise<CompanyUser> {
    const companyUser = await this.companyUserRepository.findOne({
      where: {
        company_id: companyId,
        user_id: userId,
      },
    });

    if (!companyUser) {
      throw new Error('User is not a member of this company');
    }

    companyUser.role = newRole;
    return await this.companyUserRepository.save(companyUser);
  }

  /**
   * Remove user from company
   */
  async removeMember(companyId: string, userId: string): Promise<void> {
    const companyUser = await this.companyUserRepository.findOne({
      where: {
        company_id: companyId,
        user_id: userId,
      },
    });

    if (!companyUser) {
      throw new Error('User is not a member of this company');
    }

    // Prevent removing the last OWNER
    if (companyUser.role === CompanyRole.OWNER) {
      const ownerCount = await this.companyUserRepository.count({
        where: {
          company_id: companyId,
          role: CompanyRole.OWNER,
        },
      });

      if (ownerCount === 1) {
        throw new Error('Cannot remove the last owner of the company');
      }
    }

    await this.companyUserRepository.remove(companyUser);
  }

  /**
   * Get user's role in a company
   */
  async getUserRole(companyId: string, userId: string): Promise<CompanyRole | null> {
    const companyUser = await this.companyUserRepository.findOne({
      where: {
        company_id: companyId,
        user_id: userId,
      },
    });

    return companyUser ? companyUser.role : null;
  }
}
