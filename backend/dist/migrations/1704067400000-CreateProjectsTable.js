"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateProjectsTable1704067400000 = void 0;
const typeorm_1 = require("typeorm");
class CreateProjectsTable1704067400000 {
    async up(queryRunner) {
        await queryRunner.createTable(new typeorm_1.Table({
            name: 'projects',
            columns: [
                {
                    name: 'id',
                    type: 'uuid',
                    isPrimary: true,
                    default: 'uuid_generate_v4()',
                },
                {
                    name: 'name',
                    type: 'varchar',
                    length: '255',
                    isNullable: false,
                },
                {
                    name: 'manager_id',
                    type: 'uuid',
                    isNullable: false,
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
                },
            ],
        }), true);
        await queryRunner.createForeignKey('projects', new typeorm_1.TableForeignKey({
            columnNames: ['manager_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users',
            onDelete: 'CASCADE',
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropTable('projects');
    }
}
exports.CreateProjectsTable1704067400000 = CreateProjectsTable1704067400000;
//# sourceMappingURL=1704067400000-CreateProjectsTable.js.map