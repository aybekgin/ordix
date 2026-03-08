"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddParentIdToIssues1772432600000 = void 0;
const typeorm_1 = require("typeorm");
class AddParentIdToIssues1772432600000 {
    async up(queryRunner) {
        // Add parent_id column
        await queryRunner.addColumn('issues', new typeorm_1.TableColumn({
            name: 'parent_id',
            type: 'uuid',
            isNullable: true,
            default: null,
        }));
        // Add index for better query performance
        await queryRunner.query('CREATE INDEX idx_issues_parent_id ON issues(parent_id);');
        // Add foreign key constraint with RESTRICT to prevent deletion of parent with children
        await queryRunner.createForeignKey('issues', new typeorm_1.TableForeignKey({
            columnNames: ['parent_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'issues',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE',
        }));
    }
    async down(queryRunner) {
        // Drop foreign key constraint
        const table = await queryRunner.getTable('issues');
        const foreignKey = table.foreignKeys.find((fk) => fk.columnNames.includes('parent_id'));
        if (foreignKey) {
            await queryRunner.dropForeignKey('issues', foreignKey);
        }
        // Drop index
        await queryRunner.query('DROP INDEX IF EXISTS idx_issues_parent_id;');
        // Drop column
        await queryRunner.dropColumn('issues', 'parent_id');
    }
}
exports.AddParentIdToIssues1772432600000 = AddParentIdToIssues1772432600000;
//# sourceMappingURL=1772432600000-AddParentIdToIssues.js.map