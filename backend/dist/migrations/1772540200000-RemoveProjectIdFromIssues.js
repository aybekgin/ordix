"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemoveProjectIdFromIssues1772540200000 = void 0;
const typeorm_1 = require("typeorm");
class RemoveProjectIdFromIssues1772540200000 {
    async up(queryRunner) {
        // Drop the foreign key constraint
        const table = await queryRunner.getTable('issues');
        const foreignKey = table?.foreignKeys.find((fk) => fk.columnNames.indexOf('project_id') !== -1);
        if (foreignKey) {
            await queryRunner.dropForeignKey('issues', foreignKey);
        }
        // Drop the column
        await queryRunner.dropColumn('issues', 'project_id');
    }
    async down(queryRunner) {
        // Add the column back
        await queryRunner.addColumn('issues', new typeorm_1.TableColumn({
            name: 'project_id',
            type: 'uuid',
            isNullable: true,
        }));
        // Restore the foreign key
        await queryRunner.createForeignKey('issues', new typeorm_1.TableForeignKey({
            columnNames: ['project_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'projects',
        }));
    }
}
exports.RemoveProjectIdFromIssues1772540200000 = RemoveProjectIdFromIssues1772540200000;
//# sourceMappingURL=1772540200000-RemoveProjectIdFromIssues.js.map