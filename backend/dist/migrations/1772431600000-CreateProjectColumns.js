"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateProjectColumns1772431600000 = void 0;
const typeorm_1 = require("typeorm");
class CreateProjectColumns1772431600000 {
    async up(queryRunner) {
        await queryRunner.createTable(new typeorm_1.Table({
            name: 'project_columns',
            columns: [
                {
                    name: 'id',
                    type: 'uuid',
                    isPrimary: true,
                    generationStrategy: 'uuid',
                    default: 'uuid_generate_v4()',
                },
                {
                    name: 'project_id',
                    type: 'uuid',
                    isNullable: false,
                },
                {
                    name: 'column_date',
                    type: 'date',
                    isNullable: false,
                },
                {
                    name: 'position',
                    type: 'int',
                    default: 0,
                },
                {
                    name: 'is_visible',
                    type: 'boolean',
                    default: true,
                },
                {
                    name: 'created_at',
                    type: 'timestamp',
                    default: 'CURRENT_TIMESTAMP',
                },
                {
                    name: 'updated_at',
                    type: 'timestamp',
                    default: 'CURRENT_TIMESTAMP',
                    onUpdate: 'CURRENT_TIMESTAMP',
                },
            ],
            indices: [
                {
                    name: 'IDX_project_columns_project_id',
                    columnNames: ['project_id'],
                },
                {
                    name: 'IDX_project_columns_date',
                    columnNames: ['column_date'],
                },
                {
                    name: 'IDX_project_columns_project_date',
                    columnNames: ['project_id', 'column_date'],
                    isUnique: true,
                },
            ],
        }), true);
        // Add foreign key constraint
        await queryRunner.createForeignKey('project_columns', new typeorm_1.TableForeignKey({
            columnNames: ['project_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'projects',
            onDelete: 'CASCADE',
        }));
    }
    async down(queryRunner) {
        const table = await queryRunner.getTable('project_columns');
        const foreignKey = table.foreignKeys.find((fk) => fk.columnNames.indexOf('project_id') !== -1);
        if (foreignKey) {
            await queryRunner.dropForeignKey('project_columns', foreignKey);
        }
        await queryRunner.dropTable('project_columns');
    }
}
exports.CreateProjectColumns1772431600000 = CreateProjectColumns1772431600000;
//# sourceMappingURL=1772431600000-CreateProjectColumns.js.map