"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateTaskStatusUpdateResponsiblesTable1772432400000 = void 0;
const typeorm_1 = require("typeorm");
class CreateTaskStatusUpdateResponsiblesTable1772432400000 {
    async up(queryRunner) {
        // Удаляем старую JSONB колонку если она есть
        const table = await queryRunner.getTable('task_status_updates');
        if (table && table.findColumnByName('responsibles_data')) {
            await queryRunner.dropColumn('task_status_updates', 'responsibles_data');
        }
        // Создаём junction таблицу
        await queryRunner.createTable(new typeorm_1.Table({
            name: 'task_status_update_responsibles',
            columns: [
                {
                    name: 'id',
                    type: 'uuid',
                    isPrimary: true,
                    generationStrategy: 'uuid',
                    default: 'uuid_generate_v4()',
                },
                {
                    name: 'task_status_update_id',
                    type: 'uuid',
                    isNullable: false,
                },
                {
                    name: 'user_id',
                    type: 'uuid',
                    isNullable: false,
                },
                {
                    name: 'created_at',
                    type: 'timestamp',
                    default: 'CURRENT_TIMESTAMP',
                    isNullable: false,
                },
            ],
        }), true);
        // Добавляем foreign keys
        await queryRunner.createForeignKey('task_status_update_responsibles', new typeorm_1.TableForeignKey({
            columnNames: ['task_status_update_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'task_status_updates',
            onDelete: 'CASCADE',
        }));
        await queryRunner.createForeignKey('task_status_update_responsibles', new typeorm_1.TableForeignKey({
            columnNames: ['user_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users',
            onDelete: 'CASCADE',
        }));
        // Добавляем индекс для быстрого поиска
        await queryRunner.createIndex('task_status_update_responsibles', new typeorm_1.TableIndex({
            columnNames: ['task_status_update_id'],
        }));
        await queryRunner.createIndex('task_status_update_responsibles', new typeorm_1.TableIndex({
            columnNames: ['user_id'],
        }));
    }
    async down(queryRunner) {
        await queryRunner.dropTable('task_status_update_responsibles', true);
    }
}
exports.CreateTaskStatusUpdateResponsiblesTable1772432400000 = CreateTaskStatusUpdateResponsiblesTable1772432400000;
//# sourceMappingURL=1772432400000-CreateTaskStatusUpdateResponsiblesTable.js.map