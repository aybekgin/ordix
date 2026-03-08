"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskResponseDTO = exports.UpdateTaskDTO = exports.CreateTaskDTO = void 0;
class CreateTaskDTO {
}
exports.CreateTaskDTO = CreateTaskDTO;
class UpdateTaskDTO {
}
exports.UpdateTaskDTO = UpdateTaskDTO;
class TaskResponseDTO {
    constructor(data) {
        this.id = data.id;
        this.project_id = data.project_id;
        this.name = data.name;
        this.due_date = data.due_date;
        this.assignee_id = data.assignee_id;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }
}
exports.TaskResponseDTO = TaskResponseDTO;
//# sourceMappingURL=TaskDTO.js.map