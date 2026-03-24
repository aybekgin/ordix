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
exports.IssueProject = exports.IssueLinkType = void 0;
const typeorm_1 = require("typeorm");
const Issue_1 = require("./Issue");
const Project_1 = require("./Project");
var IssueLinkType;
(function (IssueLinkType) {
    IssueLinkType["ORIGIN"] = "ORIGIN";
    IssueLinkType["ESCALATED"] = "ESCALATED";
})(IssueLinkType || (exports.IssueLinkType = IssueLinkType = {}));
let IssueProject = class IssueProject {
};
exports.IssueProject = IssueProject;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], IssueProject.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], IssueProject.prototype, "issue_id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid' }),
    __metadata("design:type", String)
], IssueProject.prototype, "project_id", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: IssueLinkType,
        default: IssueLinkType.ORIGIN,
    }),
    __metadata("design:type", String)
], IssueProject.prototype, "link_type", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Issue_1.Issue, (issue) => issue.projectLinks, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'issue_id' }),
    __metadata("design:type", Issue_1.Issue)
], IssueProject.prototype, "issue", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Project_1.Project, (project) => project.issueLinks, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'project_id' }),
    __metadata("design:type", Project_1.Project)
], IssueProject.prototype, "project", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'integer', default: 0, nullable: true }),
    __metadata("design:type", Number)
], IssueProject.prototype, "display_order", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', default: 0 }),
    __metadata("design:type", Number)
], IssueProject.prototype, "rank", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], IssueProject.prototype, "created_at", void 0);
exports.IssueProject = IssueProject = __decorate([
    (0, typeorm_1.Entity)('issue_projects'),
    (0, typeorm_1.Unique)(['issue_id', 'project_id'])
], IssueProject);
//# sourceMappingURL=IssueProject.js.map