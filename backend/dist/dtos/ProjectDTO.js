"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectResponseDTO = exports.UpdateProjectDTO = exports.CreateProjectDTO = void 0;
class CreateProjectDTO {
}
exports.CreateProjectDTO = CreateProjectDTO;
class UpdateProjectDTO {
}
exports.UpdateProjectDTO = UpdateProjectDTO;
class ProjectResponseDTO {
    constructor(data) {
        this.id = data.id;
        this.name = data.name;
        this.code = data.code;
        this.description = data.description || null;
        this.manager_id = data.manager_id;
        this.parent_id = data.parent_id || null;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }
}
exports.ProjectResponseDTO = ProjectResponseDTO;
//# sourceMappingURL=ProjectDTO.js.map