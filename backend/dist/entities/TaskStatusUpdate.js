"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskStatusUpdate = exports.StatusType = void 0;
const typeorm_1 = require("typeorm");
const Issue_1 = require("./Issue");
const User_1 = require("./User");
const TaskStatusUpdateResponsible_1 = require("./TaskStatusUpdateResponsible");
var StatusType;
(function (StatusType) {
    StatusType["IMPROVEMENT"] = "IMPROVEMENT";
    StatusType["DECLINE"] = "DECLINE";
    StatusType["NORMAL"] = "NORMAL";
    StatusType["CLOSED"] = "CLOSED";
    StatusType["FROZEN"] = "FROZEN";
    StatusType["DONE"] = "DONE";
    StatusType["REVIEW"] = "REVIEW";
    StatusType["TEST"] = "TEST";
    StatusType["PROGRESS"] = "PROGRESS";
    StatusType["BACKLOG"] = "BACKLOG";
})(StatusType || (exports.StatusType = StatusType = {}));
let TaskStatusUpdate = class TaskStatusUpdate {
};
exports.TaskStatusUpdate = TaskStatusUpdate;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], TaskStatusUpdate.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], TaskStatusUpdate.prototype, "issue_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], TaskStatusUpdate.prototype, "author_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], TaskStatusUpdate.prototype, "comment", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true }),
    __metadata("design:type", String)
], TaskStatusUpdate.prototype, "due_date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: StatusType, nullable: true }),
    __metadata("design:type", String)
], TaskStatusUpdate.prototype, "status_type", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Issue_1.Issue, (issue) => issue.statusUpdates, { eager: true }),
    (0, typeorm_1.JoinColumn)({ name: 'issue_id' }),
    __metadata("design:type", Issue_1.Issue)
], TaskStatusUpdate.prototype, "issue", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User, { eager: true }),
    (0, typeorm_1.JoinColumn)({ name: 'author_id' }),
    __metadata("design:type", User_1.User)
], TaskStatusUpdate.prototype, "author", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => TaskStatusUpdateResponsible_1.TaskStatusUpdateResponsible, (responsible) => responsible.taskStatusUpdate, { cascade: true }),
    __metadata("design:type", Array)
], TaskStatusUpdate.prototype, "responsibles", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], TaskStatusUpdate.prototype, "created_at", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], TaskStatusUpdate.prototype, "updated_at", void 0);
exports.TaskStatusUpdate = TaskStatusUpdate = __decorate([
    (0, typeorm_1.Entity)('task_status_updates')
], TaskStatusUpdate);
//# sourceMappingURL=TaskStatusUpdate.js.map