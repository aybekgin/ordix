// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveResponsibleIdFromTaskStatusUpdates1772432300000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Удаляем foreign key constraint
    await queryRunner.query(`
      ALTER TABLE task_status_updates
      DROP CONSTRAINT IF EXISTS FK_task_status_updates_responsible
    `);

    // Удаляем колонку
    await queryRunner.dropColumn('task_status_updates', 'responsible_id');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Если нужно откатить - добавляем колонку обратно
    await queryRunner.query(`
      ALTER TABLE task_status_updates
      ADD COLUMN responsible_id uuid NULL
    `);

    await queryRunner.query(`
      ALTER TABLE task_status_updates
      ADD CONSTRAINT FK_task_status_updates_responsible
      FOREIGN KEY (responsible_id)
      REFERENCES users(id)
      ON DELETE SET NULL
    `);
  }
}
