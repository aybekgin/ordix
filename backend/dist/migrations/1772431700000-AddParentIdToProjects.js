"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddParentIdToProjects1772431700000 = void 0;
const typeorm_1 = require("typeorm");
class AddParentIdToProjects1772431700000 {
    async up(queryRunner) {
        // Add parent_id column
        await queryRunner.addColumn('projects', new typeorm_1.TableColumn({
            name: 'parent_id',
            type: 'uuid',
            isNullable: true,
            default: null,
        }));
        // Add index for better query performance
        await queryRunner.query('CREATE INDEX idx_projects_parent_id ON projects(parent_id);');
        // Add foreign key constraint with RESTRICT to prevent deletion of parent with children
        await queryRunner.createForeignKey('projects', new typeorm_1.TableForeignKey({
            columnNames: ['parent_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'projects',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE',
        }));
    }
    async down(queryRunner) {
        // Drop foreign key constraint
        const table = await queryRunner.getTable('projects');
        const foreignKey = table.foreignKeys.find((fk) => fk.columnNames.includes('parent_id'));
        if (foreignKey) {
            await queryRunner.dropForeignKey('projects', foreignKey);
        }
        // Drop index
        await queryRunner.query('DROP INDEX IF EXISTS idx_projects_parent_id;');
        // Drop column
        await queryRunner.dropColumn('projects', 'parent_id');
    }
}
exports.AddParentIdToProjects1772431700000 = AddParentIdToProjects1772431700000;
//# sourceMappingURL=1772431700000-AddParentIdToProjects.js.map