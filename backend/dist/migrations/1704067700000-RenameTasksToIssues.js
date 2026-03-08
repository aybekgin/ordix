"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RenameTasksToIssues1704067700000 = void 0;
const typeorm_1 = require("typeorm");
class RenameTasksToIssues1704067700000 {
    async up(queryRunner) {
        // First, drop the foreign key from task_status_updates that references tasks
        const taskStatusUpdatesTable = await queryRunner.getTable('task_status_updates');
        if (taskStatusUpdatesTable) {
            const fk = taskStatusUpdatesTable.foreignKeys.find((fk) => fk.columnNames[0] === 'task_id' && fk.referencedTableName === 'tasks');
            if (fk) {
                await queryRunner.dropForeignKey('task_status_updates', fk);
            }
        }
        // Rename task_id column to issue_id in task_status_updates
        await queryRunner.renameColumn('task_status_updates', 'task_id', 'issue_id');
        // Rename tasks table to issues
        await queryRunner.renameTable('tasks', 'issues');
        // Recreate the foreign key with the new table and column names
        await queryRunner.createForeignKey('task_status_updates', new typeorm_1.TableForeignKey({
            columnNames: ['issue_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'issues',
            onDelete: 'CASCADE',
        }));
    }
    async down(queryRunner) {
        // Drop the foreign key from task_status_updates
        const taskStatusUpdatesTable = await queryRunner.getTable('task_status_updates');
        if (taskStatusUpdatesTable) {
            const fk = taskStatusUpdatesTable.foreignKeys.find((fk) => fk.columnNames[0] === 'issue_id' && fk.referencedTableName === 'issues');
            if (fk) {
                await queryRunner.dropForeignKey('task_status_updates', fk);
            }
        }
        // Rename issue_id column back to task_id in task_status_updates
        await queryRunner.renameColumn('task_status_updates', 'issue_id', 'task_id');
        // Rename issues table back to tasks
        await queryRunner.renameTable('issues', 'tasks');
        // Recreate the foreign key with the old table and column names
        await queryRunner.createForeignKey('task_status_updates', new typeorm_1.TableForeignKey({
            columnNames: ['task_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'tasks',
            onDelete: 'CASCADE',
        }));
    }
}
exports.RenameTasksToIssues1704067700000 = RenameTasksToIssues1704067700000;
//# sourceMappingURL=1704067700000-RenameTasksToIssues.js.map