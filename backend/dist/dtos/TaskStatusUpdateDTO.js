"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskStatusUpdateResponseDTO = exports.UpdateTaskStatusUpdateDTO = exports.CreateTaskStatusUpdateDTO = exports.StatusTypeDTO = void 0;
var StatusTypeDTO;
(function (StatusTypeDTO) {
    StatusTypeDTO["IMPROVEMENT"] = "IMPROVEMENT";
    StatusTypeDTO["DECLINE"] = "DECLINE";
    StatusTypeDTO["NORMAL"] = "NORMAL";
    StatusTypeDTO["CLOSED"] = "CLOSED";
    StatusTypeDTO["FROZEN"] = "FROZEN";
    StatusTypeDTO["DONE"] = "DONE";
    StatusTypeDTO["REVIEW"] = "REVIEW";
    StatusTypeDTO["TEST"] = "TEST";
    StatusTypeDTO["PROGRESS"] = "PROGRESS";
    StatusTypeDTO["BACKLOG"] = "BACKLOG";
})(StatusTypeDTO || (exports.StatusTypeDTO = StatusTypeDTO = {}));
class CreateTaskStatusUpdateDTO {
}
exports.CreateTaskStatusUpdateDTO = CreateTaskStatusUpdateDTO;
class UpdateTaskStatusUpdateDTO {
}
exports.UpdateTaskStatusUpdateDTO = UpdateTaskStatusUpdateDTO;
class TaskStatusUpdateResponseDTO {
    constructor(data) {
        this.id = data.id;
        this.issue_id = data.issue_id;
        this.author_id = data.author_id;
        this.comment = data.comment;
        this.status_type = data.status_type;
        this.due_date = data.due_date || null;
        this.created_at = data.created_at;
        this.updated_at = data.updated_at;
        // Преобразуем дату из created_at в формат ДД.ММ.ГГГГ
        const createdDate = new Date(data.created_at);
        const day = String(createdDate.getDate()).padStart(2, '0');
        const month = String(createdDate.getMonth() + 1).padStart(2, '0');
        const year = createdDate.getFullYear();
        this.date = `${day}.${month}.${year}`;
        // Инициализируем массив ответственных из relationship
        if (data.responsibles && Array.isArray(data.responsibles)) {
            // Если это массив junction таблицы (с user объектами)
            if (data.responsibles.length > 0 && data.responsibles[0].user) {
                this.responsibles = data.responsibles.map((r) => ({
                    id: r.user.id,
                    name: r.user.name,
                    account: r.user.account,
                }));
            }
            else if (data.responsibles.length > 0 && data.responsibles[0].id) {
                // Если это уже готовый массив пользователей
                this.responsibles = data.responsibles.map((u) => ({
                    id: u.id,
                    name: u.name,
                    account: u.account,
                }));
            }
            else {
                this.responsibles = [];
            }
        }
        else {
            this.responsibles = [];
        }
    }
}
exports.TaskStatusUpdateResponseDTO = TaskStatusUpdateResponseDTO;
//# sourceMappingURL=TaskStatusUpdateDTO.js.map