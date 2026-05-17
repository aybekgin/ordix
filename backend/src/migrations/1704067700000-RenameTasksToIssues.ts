// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableForeignKey } from 'typeorm';

export class RenameTasksToIssues1704067700000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // First, drop the foreign key from task_status_updates that references tasks
    const taskStatusUpdatesTable = await queryRunner.getTable('task_status_updates');
    if (taskStatusUpdatesTable) {
      const fk = taskStatusUpdatesTable.foreignKeys.find(
        (fk) => fk.columnNames[0] === 'task_id' && fk.referencedTableName === 'tasks'
      );
      if (fk) {
        await queryRunner.dropForeignKey('task_status_updates', fk);
      }
    }

    // Rename task_id column to issue_id in task_status_updates
    await queryRunner.renameColumn('task_status_updates', 'task_id', 'issue_id');

    // Rename tasks table to issues
    await queryRunner.renameTable('tasks', 'issues');

    // Recreate the foreign key with the new table and column names
    await queryRunner.createForeignKey(
      'task_status_updates',
      new TableForeignKey({
        columnNames: ['issue_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'issues',
        onDelete: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the foreign key from task_status_updates
    const taskStatusUpdatesTable = await queryRunner.getTable('task_status_updates');
    if (taskStatusUpdatesTable) {
      const fk = taskStatusUpdatesTable.foreignKeys.find(
        (fk) => fk.columnNames[0] === 'issue_id' && fk.referencedTableName === 'issues'
      );
      if (fk) {
        await queryRunner.dropForeignKey('task_status_updates', fk);
      }
    }

    // Rename issue_id column back to task_id in task_status_updates
    await queryRunner.renameColumn('task_status_updates', 'issue_id', 'task_id');

    // Rename issues table back to tasks
    await queryRunner.renameTable('issues', 'tasks');

    // Recreate the foreign key with the old table and column names
    await queryRunner.createForeignKey(
      'task_status_updates',
      new TableForeignKey({
        columnNames: ['task_id'],
        referencedColumnNames: ['id'],
        referencedTableName: 'tasks',
        onDelete: 'CASCADE',
      }),
    );
  }
}
