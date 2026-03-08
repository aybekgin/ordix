"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectService = void 0;
const database_1 = require("../config/database");
const Project_1 = require("../entities/Project");
const ProjectDTO_1 = require("../dtos/ProjectDTO");
const projectCodeGenerator_1 = require("../utils/projectCodeGenerator");
class ProjectService {
    constructor() {
        this.projectRepository = database_1.AppDataSource.getRepository(Project_1.Project);
    }
    /**
     * Создать новый проект
     */
    async createProject(dto) {
        // Validate parent_id if provided
        if (dto.parent_id) {
            const parentExists = await this.projectRepository.findOne({
                where: { id: dto.parent_id },
            });
            if (!parentExists) {
                throw new Error('Parent project not found');
            }
        }
        // Generate or validate code
        let code = dto.code;
        if (!code) {
            // Generate code from project name
            const allProjects = await this.projectRepository.find();
            const existingCodes = new Set(allProjects.map((p) => p.code));
            code = await (0, projectCodeGenerator_1.generateUniqueProjectCode)(dto.name, existingCodes);
        }
        else {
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
            manager_id: dto.manager_id,
            parent_id: dto.parent_id || null,
        });
        const savedProject = await this.projectRepository.save(project);
        return new ProjectDTO_1.ProjectResponseDTO(savedProject);
    }
    /**
     * Получить все проекты
     */
    async getAllProjects() {
        const projects = await this.projectRepository.find();
        return projects.map((p) => new ProjectDTO_1.ProjectResponseDTO(p));
    }
    /**
     * Получить проект по ID
     */
    async getProjectById(projectId) {
        const project = await this.projectRepository.findOne({
            where: { id: projectId },
        });
        if (!project) {
            return null;
        }
        return new ProjectDTO_1.ProjectResponseDTO(project);
    }
    /**
     * Получить проекты менеджера
     */
    async getProjectsByManager(managerId) {
        const projects = await this.projectRepository.find({
            where: { manager_id: managerId },
        });
        return projects.map((p) => new ProjectDTO_1.ProjectResponseDTO(p));
    }
    /**
     * Обновить проект
     */
    async updateProject(projectId, dto) {
        const project = await this.projectRepository.findOne({
            where: { id: projectId },
        });
        if (!project) {
            return null;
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
        if (dto.manager_id) {
            project.manager_id = dto.manager_id;
        }
        if (dto.parent_id !== undefined) {
            // Validate parent_id
            if (dto.parent_id) {
                // Check if parent exists
                const parentExists = await this.projectRepository.findOne({
                    where: { id: dto.parent_id },
                });
                if (!parentExists) {
                    throw new Error('Parent project not found');
                }
                // Check for circular dependency
                if (await this.wouldCreateCircularDependency(projectId, dto.parent_id)) {
                    throw new Error('Cannot create circular dependency: parent cannot be a descendant of this project');
                }
            }
            project.parent_id = dto.parent_id || null;
        }
        const updatedProject = await this.projectRepository.save(project);
        return new ProjectDTO_1.ProjectResponseDTO(updatedProject);
    }
    /**
     * Удалить проект
     */
    async deleteProject(projectId) {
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
     */
    async getProjectTree() {
        const projects = await this.projectRepository.query(`
      WITH RECURSIVE project_tree AS (
        -- Base case: root projects (no parent)
        SELECT p.id, p.name, p.code, p.description, p.manager_id, p.parent_id, p.created_at, p.updated_at, 0 as level
        FROM projects p
        WHERE p.parent_id IS NULL

        UNION ALL

        -- Recursive case: child projects
        SELECT p.id, p.name, p.code, p.description, p.manager_id, p.parent_id, p.created_at, p.updated_at, pt.level + 1
        FROM projects p
        INNER JOIN project_tree pt ON p.parent_id = pt.id
      )
      SELECT * FROM project_tree
      ORDER BY level, name;
    `);
        return projects;
    }
    /**
     * Получить прямых дочерних проектов
     */
    async getChildren(parentId) {
        const projects = await this.projectRepository.find({
            where: { parent_id: parentId },
            order: { name: 'ASC' },
        });
        return projects.map((p) => new ProjectDTO_1.ProjectResponseDTO(p));
    }
    /**
     * Проверить, создаст ли установка parent_id циклическую зависимость
     */
    async wouldCreateCircularDependency(projectId, potentialParentId) {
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
    async getProjectPath(projectId) {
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
exports.ProjectService = ProjectService;
//# sourceMappingURL=projectService.js.map