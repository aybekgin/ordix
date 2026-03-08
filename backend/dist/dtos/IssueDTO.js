"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IssueResponseDTO = exports.UpdateIssueDTO = exports.CreateIssueDTO = void 0;
class CreateIssueDTO {
}
exports.CreateIssueDTO = CreateIssueDTO;
class UpdateIssueDTO {
}
exports.UpdateIssueDTO = UpdateIssueDTO;
class IssueResponseDTO {
    constructor(data) {
        this.id = data.id;
        this.project_id = data.project_id;
        this.name = data.name;
        this.due_date = data.due_date;
        this.assignee_id = data.assignee_id;
        this.parent_id = data.parent_id;
        this.number = data.number;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
    }
}
exports.IssueResponseDTO = IssueResponseDTO;
//# sourceMappingURL=IssueDTO.js.map