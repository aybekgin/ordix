"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateTaskStatusUpdatesTable1704067600000 = void 0;
const typeorm_1 = require("typeorm");
class CreateTaskStatusUpdatesTable1704067600000 {
    async up(queryRunner) {
        await queryRunner.query(`CREATE TYPE status_type_enum AS ENUM ('IMPROVEMENT', 'DECLINE', 'NORMAL', 'CLOSED', 'FROZEN')`);
        await queryRunner.createTable(new typeorm_1.Table({
            name: 'task_status_updates',
            columns: [
                {
                    name: 'id',
                    type: 'uuid',
                    isPrimary: true,
                    default: 'uuid_generate_v4()',
                },
                {
                    name: 'task_id',
                    type: 'uuid',
                    isNullable: false,
                },
                {
                    name: 'author_id',
                    type: 'uuid',
                    isNullable: false,
                },
                {
                    name: 'comment',
                    type: 'text',
                    isNullable: false,
                },
                {
                    name: 'status_type',
                    type: 'status_type_enum',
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
        await queryRunner.createForeignKey('task_status_updates', new typeorm_1.TableForeignKey({
            columnNames: ['task_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'tasks',
            onDelete: 'CASCADE',
        }));
        await queryRunner.createForeignKey('task_status_updates', new typeorm_1.TableForeignKey({
            columnNames: ['author_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users',
            onDelete: 'CASCADE',
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropTable('task_status_updates');
        await queryRunner.query(`DROP TYPE status_type_enum`);
    }
}
exports.CreateTaskStatusUpdatesTable1704067600000 = CreateTaskStatusUpdatesTable1704067600000;
//# sourceMappingURL=1704067600000-CreateTaskStatusUpdatesTable.js.map