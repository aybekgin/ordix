"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddDisplayOrderToIssueProjects1772540400000 = void 0;
const typeorm_1 = require("typeorm");
class AddDisplayOrderToIssueProjects1772540400000 {
    async up(queryRunner) {
        await queryRunner.addColumn('issue_projects', new typeorm_1.TableColumn({
            name: 'display_order',
            type: 'integer',
            default: 0,
            isNullable: false,
        }));
        // Создаём индекс для оптимизации сортировки
        await queryRunner.createIndex('issue_projects', new typeorm_1.TableIndex({
            name: 'IDX_issue_projects_project_id_display_order',
            columnNames: ['project_id', 'display_order'],
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropIndex('issue_projects', 'IDX_issue_projects_project_id_display_order');
        await queryRunner.dropColumn('issue_projects', 'display_order');
    }
}
exports.AddDisplayOrderToIssueProjects1772540400000 = AddDisplayOrderToIssueProjects1772540400000;
//# sourceMappingURL=1772540400000-AddDisplayOrderToIssueProjects.js.map