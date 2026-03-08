"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProjectColumnResponseDTO = exports.UpdateProjectColumnDTO = exports.CreateProjectColumnDTO = void 0;
class CreateProjectColumnDTO {
}
exports.CreateProjectColumnDTO = CreateProjectColumnDTO;
class UpdateProjectColumnDTO {
}
exports.UpdateProjectColumnDTO = UpdateProjectColumnDTO;
class ProjectColumnResponseDTO {
    constructor(data) {
        this.id = data.id;
        this.project_id = data.project_id;
        this.column_date = data.column_date;
        this.position = data.position;
        this.is_visible = data.is_visible;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }
}
exports.ProjectColumnResponseDTO = ProjectColumnResponseDTO;
//# sourceMappingURL=ProjectColumnDTO.js.map