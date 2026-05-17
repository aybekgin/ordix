// SPDX-License-Identifier: AGPL-3.0-only

import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveUniqueConstraintTaskStatusUpdates1772540700000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Удаляем уникальный индекс чтобы разрешить несколько комментариев в один день
    await queryRunner.query(`DROP INDEX IF EXISTS idx_task_status_unique_per_day`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Восстанавливаем индекс при откате
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_task_status_unique_per_day
      ON task_status_updates(issue_id, DATE(created_at))
    `);
  }
}
