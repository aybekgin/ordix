// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddResponsibleToTaskStatusUpdates1772432100000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'task_status_updates',
      new TableColumn({
        name: 'responsible_id',
        type: 'uuid',
        isNullable: true,
      })
    );

    // Добавляем foreign key constraint
    await queryRunner.query(`
      ALTER TABLE task_status_updates
      ADD CONSTRAINT FK_task_status_updates_responsible
      FOREIGN KEY (responsible_id)
      REFERENCES users(id)
      ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE task_status_updates
      DROP CONSTRAINT FK_task_status_updates_responsible
    `);

    await queryRunner.dropColumn('task_status_updates', 'responsible_id');
  }
}
