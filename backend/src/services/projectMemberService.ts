// SPDX-License-Identifier: AGPL-3.0-only

import { AppDataSource } from '../config/database';
import { ProjectMember, ProjectPermission } from '../entities/ProjectMember';
import { Project } from '../entities/Project';
import { User } from '../entities/User';

export class ProjectMemberService {
  private projectMemberRepository = AppDataSource.getRepository(ProjectMember);
  private projectRepository = AppDataSource.getRepository(Project);
  private userRepository = AppDataSource.getRepository(User);

  /**
   * Get all members of a project
   */
  async getProjectMembers(projectId: string): Promise<{ user: User; permission: ProjectPermission; joinedAt: Date }[]> {
    const projectMembers = await this.projectMemberRepository.find({
      where: { project_id: projectId },
      relations: ['user'],
      order: { created_at: 'ASC' },
    });

    return projectMembers.map((pm) => ({
      user: pm.user,
      permission: pm.permission,
      joinedAt: pm.created_at,
    }));
  }

  /**
   * Add a user to project with specific permission
   */
  async addProjectMember(
    projectId: string,
    userId: string,
    permission: ProjectPermission = ProjectPermission.VIEWER
  ): Promise<ProjectMember> {
    // Check if user exists
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // Check if project exists
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      throw new Error('Project not found');
    }

    // Check if user is already a member
    const existingMembership = await this.projectMemberRepository.findOne({
      where: {
        project_id: projectId,
        user_id: userId,
      },
    });

    if (existingMembership) {
      throw new Error('User is already a member of this project');
    }

    // Create membership
    const projectMember = this.projectMemberRepository.create({
      project_id: projectId,
      user_id: userId,
      permission,
    });

    return await this.projectMemberRepository.save(projectMember);
  }

  /**
   * Update user's permission in project
   */
  async updateMemberPermission(
    projectId: string,
    userId: string,
    newPermission: ProjectPermission
  ): Promise<ProjectMember> {
    const projectMember = await this.projectMemberRepository.findOne({
      where: {
        project_id: projectId,
        user_id: userId,
      },
    });

    if (!projectMember) {
      throw new Error('User is not a member of this project');
    }

    projectMember.permission = newPermission;
    return await this.projectMemberRepository.save(projectMember);
  }

  /**
   * Remove user from project
   */
  async removeMember(projectId: string, userId: string): Promise<void> {
    const projectMember = await this.projectMemberRepository.findOne({
      where: {
        project_id: projectId,
        user_id: userId,
      },
    });

    if (!projectMember) {
      throw new Error('User is not a member of this project');
    }

    // Note: We allow removing the last OWNER because company OWNER/ADMIN still have access
    // This is different from company where we prevent removing the last OWNER

    await this.projectMemberRepository.remove(projectMember);
  }

  /**
   * Get user's permission in a project
   */
  async getUserPermission(projectId: string, userId: string): Promise<ProjectPermission | null> {
    const projectMember = await this.projectMemberRepository.findOne({
      where: {
        project_id: projectId,
        user_id: userId,
      },
    });

    return projectMember ? projectMember.permission : null;
  }

  /**
   * Check if user has specific permission in project
   */
  async hasPermission(projectId: string, userId: string, requiredPermission: ProjectPermission): Promise<boolean> {
    const userPermission = await this.getUserPermission(projectId, userId);

    if (!userPermission) {
      return false;
    }

    // Define permission hierarchy
    const permissionLevels = {
      [ProjectPermission.OWNER]: 4,
      [ProjectPermission.EDITOR]: 3,
      [ProjectPermission.CONTRIBUTOR]: 2,
      [ProjectPermission.VIEWER]: 1,
    };

    return permissionLevels[userPermission] >= permissionLevels[requiredPermission];
  }
}
