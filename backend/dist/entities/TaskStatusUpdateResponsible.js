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
exports.TaskStatusUpdateResponsible = void 0;
const typeorm_1 = require("typeorm");
const TaskStatusUpdate_1 = require("./TaskStatusUpdate");
const User_1 = require("./User");
let TaskStatusUpdateResponsible = class TaskStatusUpdateResponsible {
};
exports.TaskStatusUpdateResponsible = TaskStatusUpdateResponsible;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], TaskStatusUpdateResponsible.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], TaskStatusUpdateResponsible.prototype, "task_status_update_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], TaskStatusUpdateResponsible.prototype, "user_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => TaskStatusUpdate_1.TaskStatusUpdate, (update) => update.responsibles, {
        onDelete: 'CASCADE',
    }),
    (0, typeorm_1.JoinColumn)({ name: 'task_status_update_id' }),
    __metadata("design:type", TaskStatusUpdate_1.TaskStatusUpdate)
], TaskStatusUpdateResponsible.prototype, "taskStatusUpdate", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User, { eager: true, onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", User_1.User)
], TaskStatusUpdateResponsible.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], TaskStatusUpdateResponsible.prototype, "created_at", void 0);
exports.TaskStatusUpdateResponsible = TaskStatusUpdateResponsible = __decorate([
    (0, typeorm_1.Entity)('task_status_update_responsibles')
], TaskStatusUpdateResponsible);
//# sourceMappingURL=TaskStatusUpdateResponsible.js.map