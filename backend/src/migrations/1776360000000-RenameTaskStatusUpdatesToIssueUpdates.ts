// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class RenameTaskStatusUpdatesToIssueUpdates1776360000000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Rename task_status_updates table to issue_updates
    await queryRunner.renameTable('task_status_updates', 'issue_updates');

    // Rename task_status_update_responsibles table to issue_update_responsibles
    await queryRunner.renameTable('task_status_update_responsibles', 'issue_update_responsibles');

    // Rename the foreign key column in issue_update_responsibles
    await queryRunner.renameColumn(
      'issue_update_responsibles',
      'task_status_update_id',
      'issue_update_id'
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Rename issue_update_responsibles back to task_status_update_responsibles
    await queryRunner.renameColumn(
      'issue_update_responsibles',
      'issue_update_id',
      'task_status_update_id'
    );

    // Rename issue_update_responsibles table back to task_status_update_responsibles
    await queryRunner.renameTable('issue_update_responsibles', 'task_status_update_responsibles');

    // Rename issue_updates table back to task_status_updates
    await queryRunner.renameTable('issue_updates', 'task_status_updates');
  }
}
