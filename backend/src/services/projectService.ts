// SPDX-License-Identifier: AGPL-3.0-only

import { AppDataSource } from '../config/database';
import { Project } from '../entities/Project';
import { CreateProjectDTO, UpdateProjectDTO, ProjectResponseDTO } from '../dtos/ProjectDTO';
import { generateProjectCode, generateUniqueProjectCode } from '../utils/projectCodeGenerator';

export class ProjectService {
  private projectRepository = AppDataSource.getRepository(Project);

  /**
   * Создать новый проект
   * @param dto - данные проекта
   * @param userId - ID пользователя-создателя (автоматически добавляется как OWNER в ProjectMember)
   */
  async createProject(dto: CreateProjectDTO, userId: string): Promise<ProjectResponseDTO> {
    let companyId = dto.company_id;

    // Validate parent_id if provided and inherit company_id
    if (dto.parent_id) {
      const parent = await this.projectRepository.findOne({
        where: { id: dto.parent_id },
      });
      if (!parent) {
        throw new Error('Parent project not found');
      }
      // Child projects inherit company_id from parent
      companyId = parent.company_id;
    } else {
      // Root projects must have company_id
      if (!companyId) {
        throw new Error('company_id is required for root projects');
      }
    }

    // Generate or validate code
    let code = dto.code;
    if (!code) {
      // Generate code from project name
      const allProjects = await this.projectRepository.find();
      const existingCodes = new Set(allProjects.map((p) => p.code));
      code = await generateUniqueProjectCode(dto.name, existingCodes);
    } else {
      // Validate code format (letters only, max 5 chars)
      if (!/^[A-Z]+$/.test(code)) {
        throw new Error('Project code must contain only uppercase letters (A-Z)');
      }
      if (code.length > 5) {
        throw new Error('Project code must be no longer than 5 characters');
      }
      // Validate that code is unique
      const existingCode = await this.projectRepository.findOne({
        where: { code: code },
      });
      if (existingCode) {
        throw new Error(`Project code '${code}' already exists`);
      }
    }

    const project = this.projectRepository.create({
      name: dto.name,
      code: code,
      description: dto.description || null,
      parent_id: dto.parent_id || null,
      company_id: companyId,
    });

    const savedProject = await this.projectRepository.save(project);
    return new ProjectResponseDTO(savedProject);
  }

  /**
   * Получить все проекты
   */
  async getAllProjects(): Promise<ProjectResponseDTO[]> {
    const projects = await this.projectRepository.find();
    return projects.map((p) => new ProjectResponseDTO(p));
  }

  /**
   * Получить проект по ID
   */
  async getProjectById(projectId: string): Promise<ProjectResponseDTO | null> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      return null;
    }

    return new ProjectResponseDTO(project);
  }

  /**
   * Получить проект по коду
   */
  async getProjectByCode(code: string): Promise<ProjectResponseDTO | null> {
    const project = await this.projectRepository.findOne({
      where: { code: code.toUpperCase() },
    });

    if (!project) {
      return null;
    }

    return new ProjectResponseDTO(project);
  }

  /**
   * Обновить проект
   */
  async updateProject(projectId: string, dto: UpdateProjectDTO): Promise<ProjectResponseDTO | null> {
    const project = await this.projectRepository.findOne({
      where: { id: projectId },
    });

    if (!project) {
      return null;
    }

    // Prevent changing company_id for child projects
    if (dto.company_id !== undefined && project.parent_id) {
      throw new Error('Cannot change company_id for child projects. Company is inherited from parent.');
    }

    if (dto.name) {
      project.name = dto.name;
    }
    if (dto.code) {
      // Validate code format (letters only, max 5 chars)
      if (!/^[A-Z]+$/.test(dto.code)) {
        throw new Error('Project code must contain only uppercase letters (A-Z)');
      }
      if (dto.code.length > 5) {
        throw new Error('Project code must be no longer than 5 characters');
      }
      // Validate that new code is unique
      const existingCode = await this.projectRepository.findOne({
        where: { code: dto.code },
      });
      if (existingCode && existingCode.id !== projectId) {
        throw new Error(`Project code '${dto.code}' already exists`);
      }
      project.code = dto.code;
    }
    if (dto.description !== undefined) {
      project.description = dto.description || null;
    }
    if (dto.parent_id !== undefined) {
      // Validate parent_id
      if (dto.parent_id) {
        // Check if parent exists
        const parent = await this.projectRepository.findOne({
          where: { id: dto.parent_id },
        });
        if (!parent) {
          throw new Error('Parent project not found');
        }
        // Check for circular dependency
        if (await this.wouldCreateCircularDependency(projectId, dto.parent_id)) {
          throw new Error('Cannot create circular dependency: parent cannot be a descendant of this project');
        }
        // When setting a parent, inherit company_id from parent
        project.company_id = parent.company_id;
      } else {
        // When removing parent, company_id must be provided
        if (!dto.company_id && !project.company_id) {
          throw new Error('company_id is required when removing parent');
        }
      }
      project.parent_id = dto.parent_id || null;
    }
    if (dto.company_id !== undefined && !project.parent_id) {
      // Only allow changing company_id for root projects
      project.company_id = dto.company_id;
    }
    if (dto.sprint_name !== undefined) {
      project.sprint_name = dto.sprint_name || null;
    }
    if (dto.sprint_goal !== undefined) {
      project.sprint_goal = dto.sprint_goal || null;
    }

    const updatedProject = await this.projectRepository.save(project);
    return new ProjectResponseDTO(updatedProject);
  }

  /**
   * Удалить проект
   */
  async deleteProject(projectId: string): Promise<boolean> {
    // Check if project has children
    const hasChildren = await this.projectRepository.findOne({
      where: { parent_id: projectId },
    });

    if (hasChildren) {
      throw new Error('Cannot delete project with child projects. Please move or delete child projects first.');
    }

    const result = await this.projectRepository.delete(projectId);
    return result.affected ? result.affected > 0 : false;
  }

  /**
   * Получить полное дерево проектов с использованием рекурсивного CTE
   * @param companyIds - optional array of company IDs to filter by
   */
  async getProjectTree(companyIds?: string[]): Promise<any[]> {
    let query: string;
    let params: any[] = [];

    if (companyIds && companyIds.length > 0) {
      // Filter by company IDs
      query = `
        WITH RECURSIVE project_tree AS (
          -- Base case: root projects (no parent) filtered by company
          SELECT p.id, p.name, p.code, p.description, p.parent_id, p.company_id, p.created_at, p.updated_at, 0 as level
          FROM projects p
          WHERE p.parent_id IS NULL AND p.company_id = ANY($1)

          UNION ALL

          -- Recursive case: child projects
          SELECT p.id, p.name, p.code, p.description, p.parent_id, p.company_id, p.created_at, p.updated_at, pt.level + 1
          FROM projects p
          INNER JOIN project_tree pt ON p.parent_id = pt.id
        )
        SELECT * FROM project_tree
        ORDER BY level, name;
      `;
      params = [companyIds];
    } else {
      // No filter - return all projects
      query = `
        WITH RECURSIVE project_tree AS (
          -- Base case: root projects (no parent)
          SELECT p.id, p.name, p.code, p.description, p.parent_id, p.company_id, p.created_at, p.updated_at, 0 as level
          FROM projects p
          WHERE p.parent_id IS NULL

          UNION ALL

          -- Recursive case: child projects
          SELECT p.id, p.name, p.code, p.description, p.parent_id, p.company_id, p.created_at, p.updated_at, pt.level + 1
          FROM projects p
          INNER JOIN project_tree pt ON p.parent_id = pt.id
        )
        SELECT * FROM project_tree
        ORDER BY level, name;
      `;
    }

    const projects = await this.projectRepository.query(query, params);
    return projects;
  }

  /**
   * Получить прямых дочерних проектов
   */
  async getChildren(parentId: string): Promise<ProjectResponseDTO[]> {
    const projects = await this.projectRepository.find({
      where: { parent_id: parentId },
      order: { name: 'ASC' },
    });

    return projects.map((p) => new ProjectResponseDTO(p));
  }

  /**
   * Проверить, создаст ли установка parent_id циклическую зависимость
   */
  private async wouldCreateCircularDependency(projectId: string, potentialParentId: string): Promise<boolean> {
    // If we're trying to set a project as its own parent
    if (projectId === potentialParentId) {
      return true;
    }

    // Check if potentialParentId is a descendant of projectId
    const descendants = await this.projectRepository.query(`
      WITH RECURSIVE descendants AS (
        SELECT id FROM projects WHERE id = $1

        UNION ALL

        SELECT p.id FROM projects p
        INNER JOIN descendants d ON p.parent_id = d.id
      )
      SELECT id FROM descendants WHERE id = $2;
    `, [projectId, potentialParentId]);

    return descendants.length > 0;
  }

  /**
   * Получить полный путь проекта (родители)
   */
  async getProjectPath(projectId: string): Promise<Project[]> {
    const path = await this.projectRepository.query(`
      WITH RECURSIVE path AS (
        SELECT * FROM projects WHERE id = $1

        UNION ALL

        SELECT p.* FROM projects p
        INNER JOIN path path_item ON p.id = path_item.parent_id
      )
      SELECT * FROM path;
    `, [projectId]);

    return path;
  }
}
